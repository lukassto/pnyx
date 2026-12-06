// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS, ok } from '@pnyx/core';
import type { BuiltinThemeName, ResolvedTheme, ThemeOverrides, ThemePack } from '@pnyx/render';
import { BUILTIN_THEMES } from '@pnyx/render';
import { failWith } from '../errors';
import type { Problem, Res } from '../errors';
import { join } from '../paths';
import { loadPack } from './project-files';
import { hasThemeExtension, resolveThemeFile } from './theme-path';
import type { ServiceDeps } from '../ports';

export { readThemeFile } from './theme-file';

export const isBuiltinTheme = (name: string): name is BuiltinThemeName => name in BUILTIN_THEMES;

export const DEFAULT_THEME: BuiltinThemeName = DEFAULTS.theme.builtIn[0];

export interface ThemeRequest {
  /** Theme name or file from a flag or the config. Wins over the deck. */
  readonly override?: string | undefined;
  readonly fromDeck?: string | undefined;
  /** Folder of the deck, the base of file themes and of font files. */
  readonly dir: string;
  readonly overrides?: ThemeOverrides;
}

export interface LoadedTheme {
  readonly theme: ResolvedTheme;
  /** Set for a theme file: the pack with the files beside it. */
  readonly pack?: ThemePack;
  readonly problems: readonly Problem[];
}

/** The theme of a deck: a built-in name, or a file read as a theme pack with its own folder. */
export async function loadTheme(
  deps: Pick<ServiceDeps, 'fs' | 'renderer'>,
  request: ThemeRequest,
): Promise<Res<LoadedTheme>> {
  const spec = request.override ?? request.fromDeck ?? DEFAULT_THEME;
  if (isBuiltinTheme(spec)) {
    const theme = deps.renderer.resolveTheme(spec, request.overrides);
    return theme.ok ? ok({ theme: theme.value, problems: [] }) : theme;
  }
  const file = await resolveThemeFile(deps.fs, request.dir, spec);
  // A named file that does not exist still goes to the loader, which reports the read error.
  if (file === undefined && !hasThemeExtension(spec))
    return failWith('E_CLI_THEME_NOT_FOUND', { name: spec });
  const loaded = await loadPack(deps.fs, join(request.dir, file ?? spec));
  if (!loaded.ok) return loaded;
  const { pack, problems } = loaded.value;
  const theme = deps.renderer.resolveTheme(pack.theme, request.overrides, pack.assets);
  return theme.ok ? ok({ theme: theme.value, pack, problems }) : theme;
}
