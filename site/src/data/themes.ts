import { DEFAULTS } from '@pnyx/core';
import { BUILTIN_THEMES } from '@pnyx/render';
import type { BuiltinThemeName } from '@pnyx/render';

/**
 * The built-in themes as the site shows them. Colours, modes and labels come from `@pnyx/render`
 * at build time; only the one-line mood is written here. The ids must equal the core's list, so a
 * theme added there fails the build until it has a mood.
 */
export const MOODS: Readonly<Record<BuiltinThemeName, string>> = {
  'cyan-mint': 'Dark teal, glow, hairline cards',
  'clean-light': 'White, calm, accent bar',
  'warm-editorial': 'Paper, serif, hairlines',
  'mono-terminal': 'Black, green, monospace',
  'bold-gradient': 'Deep violet, rounded cards',
  'mono-bw': 'Black and white, hard rules',
};

export interface ThemeSpec {
  id: BuiltinThemeName;
  label: string;
  mood: string;
  mode: 'light' | 'dark';
  /** Folder of the static preview below `live/`, see scripts/live-demos.ts. */
  liveId: string;
  swatches: readonly { name: string; value: string }[];
}

const SWATCH_KEYS = ['bg', 'surface', 'ink', 'muted', 'accent', 'accentAlt'] as const;

export const THEMES: readonly ThemeSpec[] = DEFAULTS.theme.builtIn.map((id) => {
  const theme = BUILTIN_THEMES[id];
  return {
    id,
    label: theme.label ?? id,
    mood: MOODS[id],
    mode: theme.mode,
    liveId: `preview-${id}`,
    swatches: SWATCH_KEYS.map((name) => ({ name, value: theme.colors[name] })),
  };
});
