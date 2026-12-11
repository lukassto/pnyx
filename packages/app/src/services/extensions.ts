// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { BUILTIN_LAYOUTS, createLayoutRegistry, DEFAULT_ICONS } from '@pnyx/render';
import { fail, ok } from '@pnyx/core';
import { APP_DEFAULTS } from '../config/defaults';
import { failWith, problem } from '../errors';
import type { Res } from '../errors';
import { join } from '../paths';
import type { ServiceDeps } from '../ports';
import { readDesign } from './design-file';
import { textBytes } from './fs-util';
import type { FileEntry } from './fs-util';
import { SCAFFOLDS } from './scaffolds';

/** Writes the starter files of a new theme, layout or component. */
export async function scaffoldService(
  deps: Pick<ServiceDeps, 'fs'>,
  input: { kind: keyof typeof SCAFFOLDS; name: string; dir: string; force: boolean },
): Promise<Res<{ files: readonly FileEntry[] }>> {
  if (!APP_DEFAULTS.name.test(input.name))
    return failWith('E_CLI_NAME_INVALID', { name: input.name });
  const scaffold = SCAFFOLDS[input.kind];
  const files = scaffold.files(input.name).map((f) => ({
    ...f,
    path: join(input.dir, scaffold.dir, f.path),
  }));
  if (!input.force)
    for (const f of files)
      if (await deps.fs.exists(f.path)) return failWith('E_FS_EXISTS', { path: f.path });
  for (const f of files) {
    const written = await deps.fs.writeText(f.path, f.text);
    if (!written.ok) return written;
  }
  return ok({ files: files.map((f) => ({ path: f.path, bytes: textBytes(f.text) })) });
}

export interface LayoutEntry {
  readonly type: string;
  readonly source: 'builtin' | 'project';
  readonly fields: readonly string[];
  /** Why the layout.pnyx cannot be used, when it cannot. */
  readonly invalid?: string;
}

/** Project layouts are listed with the fields of their layout.pnyx, or with the reason it is invalid. */
export async function layoutList(
  deps: Pick<ServiceDeps, 'fs'>,
  dir: string,
): Promise<LayoutEntry[]> {
  const builtin = createLayoutRegistry({ builtin: BUILTIN_LAYOUTS }).list();
  const out: LayoutEntry[] = builtin.map((l) => ({
    type: l.type,
    source: 'builtin',
    fields: l.fields,
  }));
  const entries = await deps.fs.list(join(dir, APP_DEFAULTS.files.layoutsDir));
  if (!entries.ok) return out;
  for (const e of entries.value.filter((x) => x.kind === 'dir')) {
    const folder = join(dir, APP_DEFAULTS.files.layoutsDir, e.name);
    const def = await readDesign(deps.fs, join(folder, APP_DEFAULTS.files.layoutDef), 'layout');
    const fields = def.ok ? Object.keys(def.value.fields) : [];
    const invalid = def.ok ? undefined : def.error[0]?.message;
    out.push({
      type: e.name,
      source: 'project',
      fields,
      ...(invalid === undefined ? {} : { invalid }),
    });
  }
  return out;
}

const MAX_ICON_BYTES = 20_000;
/** What an svg must not hold to be inlined or copied: scripts, styles, handlers, outside references. */
export const UNSAFE_SVG =
  /<script|<foreignObject|<style|<iframe|<!ENTITY|\son\w+\s*=|javascript:|(?:href|src)\s*=\s*["'](?!#)/i;

/** Copies a safe SVG into the icons folder of the project. */
export async function iconsAdd(
  deps: Pick<ServiceDeps, 'fs'>,
  input: { file: string; name: string | undefined; dir: string; force: boolean },
): Promise<Res<{ file: string; name: string; replacesBuiltin: boolean }>> {
  const text = await deps.fs.readText(input.file);
  if (!text.ok) return text;
  const base = input.name ?? (input.file.split('/').pop() ?? '').replace(/\.svg$/i, '');
  if (!APP_DEFAULTS.name.test(base)) return failWith('E_CLI_NAME_INVALID', { name: base });
  const svg = text.value.trim();
  // Icons are inlined into decks: they need a viewBox to scale and no script, style or external reference.
  const reason =
    text.value.length > MAX_ICON_BYTES
      ? 'larger than 20 kB'
      : !/^<svg[\s>]/i.test(svg.replace(/^<\?xml[^>]*>\s*/i, ''))
        ? 'not an svg element'
        : !/viewBox\s*=/.test(svg)
          ? 'no viewBox'
          : UNSAFE_SVG.test(svg)
            ? 'contains script, style, event handlers or external references'
            : undefined;
  if (reason !== undefined)
    return fail([problem('E_CLI_ICON_INVALID', { path: input.file, detail: reason })]);
  const target = join(input.dir, APP_DEFAULTS.files.iconsDir, `${base}.svg`);
  if (!input.force && (await deps.fs.exists(target)))
    return failWith('E_FS_EXISTS', { path: target });
  const written = await deps.fs.writeText(target, `${svg}\n`);
  return written.ok
    ? ok({ file: target, name: base, replacesBuiltin: base in DEFAULT_ICONS })
    : written;
}
