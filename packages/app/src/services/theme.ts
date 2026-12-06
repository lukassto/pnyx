// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { fail, ok, parseDeck, serializePnyxFile } from '@pnyx/core';
import type { Theme } from '@pnyx/core';
import { BUILTIN_THEMES, checkContrast } from '@pnyx/render';
import type { ContrastResult } from '@pnyx/render';
import { APP_DEFAULTS } from '../config/defaults';
import { asProblems, failWith } from '../errors';
import type { Res } from '../errors';
import { dirname, join } from '../paths';
import type { ServiceDeps } from '../ports';
import { locateDeck } from './deck';
import { DEFAULT_THEME, isBuiltinTheme, readThemeFile } from './theme-load';
import { hasThemeExtension, resolveThemeFile } from './theme-path';

export interface ThemeEntry {
  readonly name: string;
  readonly source: 'builtin' | 'project';
  readonly mode: string;
  readonly label: string;
}

/** Lists built-in and project themes. */
export async function themeList(deps: Pick<ServiceDeps, 'fs'>): Promise<ThemeEntry[]> {
  const out: ThemeEntry[] = Object.entries(BUILTIN_THEMES).map(([name, t]) => ({
    name,
    source: 'builtin',
    mode: t.mode,
    label: t.label ?? name,
  }));
  // A theme file at the top, in `themes/`, or a pack folder `themes/<name>/theme.pnyx`.
  const files: string[] = [];
  for (const dir of ['.', APP_DEFAULTS.files.themesDir]) {
    const entries = await deps.fs.list(dir);
    if (!entries.ok) continue;
    files.push(
      ...entries.value
        .filter((x) => x.kind === 'file' && hasThemeExtension(x.name))
        .map((x) => join(dir, x.name)),
    );
    if (dir === APP_DEFAULTS.files.themesDir)
      for (const pack of entries.value.filter((x) => x.kind === 'dir')) {
        const file = join(dir, pack.name, APP_DEFAULTS.files.theme);
        if (await deps.fs.exists(file)) files.push(file);
      }
  }
  for (const file of files) {
    const theme = await readThemeFile(deps.fs, file);
    if (theme.ok)
      out.push({
        name: file.replace(/^\.\//, ''),
        source: 'project',
        mode: theme.value.mode,
        label: theme.value.label ?? theme.value.name,
      });
  }
  return out;
}

export interface ThemeDetails {
  readonly name: string;
  readonly theme: Theme;
  readonly contrast: readonly ContrastResult[];
}

/** Reads one theme by name with its resolved tokens. */
export async function themeShow(
  deps: Pick<ServiceDeps, 'fs'>,
  name: string,
): Promise<Res<ThemeDetails>> {
  let theme: Theme;
  if (isBuiltinTheme(name)) theme = BUILTIN_THEMES[name];
  else {
    const file = await resolveThemeFile(deps.fs, '.', name);
    if (file === undefined) return failWith('E_CLI_THEME_NOT_FOUND', { name });
    const read = await readThemeFile(deps.fs, file);
    if (!read.ok) return read;
    theme = read.value;
  }
  return ok({ name, theme, contrast: checkContrast(theme.colors) });
}

/** Sets `theme:` in the frontmatter text and leaves every other byte of the file alone. */
export function setThemeInSource(source: string, theme: string): string {
  const eol = source.includes('\r\n') ? '\r\n' : '\n';
  const lines = source.split(/\r?\n/);
  const end = lines.indexOf('---', 1);
  const line = `theme: ${theme}`;
  const at = lines.slice(0, end).findIndex((l) => l.startsWith('theme:'));
  if (at >= 0) lines[at] = line;
  else lines.splice(end, 0, line);
  return lines.join(eol);
}

/** Sets the theme of a deck and reports the one it replaced. */
export async function themeApply(
  deps: ServiceDeps,
  input: { name: string; deck: string | undefined },
): Promise<Res<{ file: string; theme: string; previous: string }>> {
  const where = await locateDeck(deps.fs, input.deck);
  const source = await deps.fs.readText(where.file);
  if (!source.ok) return source;
  let chosen = input.name;
  if (!isBuiltinTheme(input.name)) {
    const file = await resolveThemeFile(deps.fs, where.dir, input.name);
    if (file === undefined) return failWith('E_CLI_THEME_NOT_FOUND', { name: input.name });
    const theme = await readThemeFile(deps.fs, join(where.dir, file));
    if (!theme.ok) return theme;
    chosen = file;
  }
  const before = parseDeck(source.value);
  if (!before.ok) return fail(asProblems(before.error));
  const next = setThemeInSource(source.value, chosen);
  const after = parseDeck(next);
  if (!after.ok) return fail(asProblems(after.error));
  const written = await deps.fs.writeText(where.file, next);
  if (!written.ok) return written;
  return ok({
    file: where.file,
    theme: chosen,
    previous: before.value.deck.meta.theme ?? DEFAULT_THEME,
  });
}

/** Writes a new theme file that starts from an existing one. */
export async function themeNew(
  deps: ServiceDeps,
  input: { name: string; from: string; dir: string; force: boolean },
): Promise<Res<{ file: string }>> {
  if (!APP_DEFAULTS.name.test(input.name))
    return failWith('E_CLI_NAME_INVALID', { name: input.name });
  if (!isBuiltinTheme(input.from)) return failWith('E_CLI_THEME_NOT_FOUND', { name: input.from });
  const file = join(input.dir, APP_DEFAULTS.files.themesDir, input.name, APP_DEFAULTS.files.theme);
  if (!input.force && (await deps.fs.exists(file))) return failWith('E_FS_EXISTS', { path: file });
  const theme: Theme = { ...BUILTIN_THEMES[input.from], name: input.name, label: input.name };
  const text = serializePnyxFile('theme', theme);
  if (!text.ok) return fail(asProblems(text.error));
  const written = await deps.fs.writeText(file, text.value);
  if (!written.ok) return written;
  // The pack stylesheet needs `trust: extended`. It starts empty so there is a place to write to.
  const css = join(dirname(file), APP_DEFAULTS.files.customCss);
  const sheet = await deps.fs.writeText(css, '/* Scoped to the stage. Needs trust: extended. */\n');
  return sheet.ok ? ok({ file }) : sheet;
}
