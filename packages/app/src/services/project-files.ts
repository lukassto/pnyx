// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import type { ExtensionFiles, TemplateLayoutSource, ThemePack } from '@pnyx/render';
import { APP_DEFAULTS } from '../config/defaults';
import type { Problem, Res } from '../errors';
import { join } from '../paths';
import type { FsPort } from '../ports';
import { walk } from './fs-util';
import { readDesign } from './design-file';
import { readThemeFile } from './theme-file';

const F = APP_DEFAULTS.files;

export interface Loaded {
  readonly files: ExtensionFiles;
  /** Files that could not be read or parsed. The build stops on errors among them. */
  readonly problems: readonly Problem[];
}

async function names(fs: FsPort, dir: string, kind: 'file' | 'dir', ext = ''): Promise<string[]> {
  const entries = await fs.list(dir);
  if (!entries.ok) return [];
  return entries.value.filter((e) => e.kind === kind && e.name.endsWith(ext)).map((e) => e.name);
}

async function readLayout(
  fs: FsPort,
  dir: string,
  name: string,
  problems: Problem[],
): Promise<TemplateLayoutSource | undefined> {
  const base = join(dir, F.layoutsDir, name);
  const html = await fs.readText(join(base, 'layout.html'));
  const def = await readDesign(fs, join(base, F.layoutDef), 'layout');
  if (!html.ok || !def.ok) {
    problems.push(...(html.ok ? (def.ok ? [] : def.error) : html.error));
    return undefined;
  }
  const css = await fs.readText(join(base, 'layout.css'));
  return {
    name,
    html: html.value,
    yaml: def.value,
    file: F.layoutDef,
    ...(css.ok ? { css: css.value } : {}),
  };
}

/**
 * The extension files of a folder: layouts, components, icons, `custom.css` and scripts. Reading
 * them is the CLI's job and gating them by trust level is render's, so every file is read and
 * render ignores what the deck's level does not allow, with `E_TRUST_FILE_IGNORED`.
 */
export async function loadExtensionFiles(
  fs: FsPort,
  dir: string,
  options: { scripts: boolean },
): Promise<Loaded> {
  const problems: Problem[] = [];
  const layouts: TemplateLayoutSource[] = [];
  for (const name of await names(fs, join(dir, F.layoutsDir), 'dir')) {
    const layout = await readLayout(fs, dir, name, problems);
    if (layout !== undefined) layouts.push(layout);
  }
  const collect = async (folder: string, ext: string): Promise<Record<string, string>> => {
    const out: Record<string, string> = {};
    for (const file of await names(fs, join(dir, folder), 'file', ext)) {
      const text = await fs.readText(join(dir, folder, file));
      if (text.ok) out[file.slice(0, -ext.length)] = text.value;
      else problems.push(...text.error);
    }
    return out;
  };
  const components = await collect(F.componentsDir, '.html');
  const icons = await collect(F.iconsDir, '.svg');
  const css = await fs.readText(join(dir, F.customCss));
  const scripts: Record<string, string> = {};
  if (options.scripts) {
    const main = await fs.readText(join(dir, F.customScript));
    if (main.ok) scripts[F.customScript] = main.value;
    for (const [name, text] of Object.entries(await collect(F.scriptsDir, '.js')))
      scripts[`${name}.js`] = text;
  }
  const files: ExtensionFiles = {
    ...(layouts.length > 0 ? { layouts } : {}),
    ...(Object.keys(components).length > 0 ? { components } : {}),
    ...(Object.keys(icons).length > 0 ? { icons } : {}),
    ...(css.ok ? { css: css.value } : {}),
    ...(Object.keys(scripts).length > 0 ? { scripts } : {}),
  };
  return { files, problems };
}

/** A theme pack: `theme.pnyx` plus the extension files and the `assets/` and `fonts/` next to it. */
export async function loadPack(
  fs: FsPort,
  themeFile: string,
): Promise<Res<{ pack: ThemePack; problems: readonly Problem[] }>> {
  const theme = await readThemeFile(fs, themeFile);
  if (!theme.ok) return theme;
  const dir = themeFile.includes('/') ? themeFile.slice(0, themeFile.lastIndexOf('/')) : '.';
  const loaded = await loadExtensionFiles(fs, dir, { scripts: false });
  const assets: Record<string, Uint8Array> = {};
  for (const folder of [APP_DEFAULTS.files.assetsDir, 'fonts']) {
    const found = await walk(fs, join(dir, folder));
    if (!found.ok) continue;
    for (const rel of found.value) {
      const bytes = await fs.readBytes(join(dir, folder, rel));
      if (bytes.ok) assets[`${folder}/${rel}`] = bytes.value;
    }
  }
  return ok({
    pack: { ...loaded.files, name: theme.value.name, theme: theme.value, assets },
    problems: loaded.problems,
  });
}
