// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS, errorIssue, fail, ok, validateTheme, warningIssue } from '@pnyx/core';
import type { Issue, Result, Theme } from '@pnyx/core';
import type { AssetMap, ResolvedTheme } from '../types';
import { BUILTIN_THEMES } from './builtin/index';
import type { BuiltinThemeName } from './builtin/index';
import { checkContrast } from './contrast';
import { resolveFonts } from './fonts';
import { deepMerge } from './merge';

/** Values a caller may change on top of a theme. Same shape as a theme, every part optional. */
export type ThemeOverrides = {
  [K in keyof Theme]?: Theme[K] extends object ? Partial<Theme[K]> : Theme[K];
};

/** The colours of the alternate scheme: `colorsAlt` laid over the main colours. */
export function altColors(theme: Theme): Theme['colors'] {
  const merged: Record<string, string> = { ...theme.colors };
  for (const [key, value] of Object.entries(theme.colorsAlt ?? {}))
    if (value !== undefined) merged[key] = value;
  return merged as Theme['colors'];
}

const isBuiltin = (name: string): name is BuiltinThemeName => name in BUILTIN_THEMES;

/**
 * Validates a theme, applies overrides and attaches its font files. Contrast problems are
 * warnings so that a brand colour never blocks a build. `assets` supplies custom font files.
 */
export function resolveTheme(
  themeOrName: Theme | BuiltinThemeName,
  overrides?: ThemeOverrides,
  assets: AssetMap = {},
): Result<ResolvedTheme, Issue[]> {
  let base: Theme;
  if (typeof themeOrName === 'string') {
    if (!isBuiltin(themeOrName))
      return fail([
        errorIssue('E_RENDER_THEME_UNKNOWN', {
          theme: themeOrName,
          allowed: DEFAULTS.theme.builtIn.join(', '),
        }),
      ]);
    base = BUILTIN_THEMES[themeOrName];
  } else base = themeOrName;
  const checked = validateTheme(deepMerge(base, overrides));
  if (!checked.ok) return fail([...checked.error]);
  const theme = checked.value;
  const { fonts, missing } = resolveFonts(theme, assets);
  const warnings: Issue[] = missing.map((src) => warningIssue('E_RENDER_FONT_MISSING', { src }));
  const schemes = theme.colorsAlt === undefined ? [theme.colors] : [theme.colors, altColors(theme)];
  for (const colors of schemes)
    for (const result of checkContrast(colors).filter((r) => !r.passes))
      warnings.push(
        warningIssue('E_RENDER_THEME_CONTRAST', {
          pair: result.pair,
          ratio: result.ratio.toFixed(2),
          min: result.min,
        }),
      );
  return ok({ name: theme.name, theme, fonts, warnings });
}
