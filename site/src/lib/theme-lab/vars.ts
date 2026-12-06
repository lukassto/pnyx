import type { Theme } from '@pnyx/core';
import { contrastRatio, parseColor } from '@pnyx/render';

/** Mirrors the custom properties `compileThemeCss` writes (see tests/theme-lab.test.ts, which checks the names). */
const COLOR_VARS: Readonly<Record<keyof Theme['colors'], string>> = {
  bg: '--pnx-bg',
  bgAlt: '--pnx-bg-alt',
  surface: '--pnx-surface',
  ink: '--pnx-ink',
  muted: '--pnx-muted',
  dim: '--pnx-dim',
  accent: '--pnx-accent',
  accentAlt: '--pnx-accent-alt',
  good: '--pnx-good',
  bad: '--pnx-bad',
  line: '--pnx-line',
};

const stack = (r: { family: string; cyrillicFallback: string; fallback: string }): string =>
  `'${r.family}','${r.cyrillicFallback}',${r.fallback}`;

/** The colour that reads best on the accent, same rule as the renderer. */
function onAccent(colors: Theme['colors']): string {
  const accent = parseColor(colors.accent);
  const bg = parseColor(colors.bg);
  const ink = parseColor(colors.ink);
  if (!accent || !bg || !ink) return colors.bg;
  return contrastRatio(bg, accent) >= contrastRatio(ink, accent) ? colors.bg : colors.ink;
}

/** Custom properties to set on the root element of a deck page. */
export function themeVars(theme: Theme): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const [key, name] of Object.entries(COLOR_VARS)) vars[name] = theme.colors[key as keyof Theme['colors']];
  vars['--pnx-on-accent'] = onAccent(theme.colors);
  vars['--pnx-font-body'] = stack(theme.fonts.body);
  vars['--pnx-font-heading'] = stack(theme.fonts.heading);
  vars['--pnx-font-mono'] = stack(theme.fonts.mono);
  vars['--pnx-radius-card'] = theme.radius.card;
  vars['--pnx-radius-image'] = theme.radius.image ?? theme.radius.card;
  vars['--pnx-radius-button'] = theme.radius.button ?? theme.radius.card;
  return vars;
}

/** The variables as a CSS rule, for the code view. */
export const varsCss = (vars: Record<string, string>): string =>
  `:root {\n${Object.entries(vars).map(([k, v]) => `  ${k}: ${v};`).join('\n')}\n}`;
