// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Theme } from '@pnyx/core';
import { RENDER_DEFAULTS } from '../config/defaults';
import { contrastRatio, over, parseColor } from './color';

type Colors = Theme['colors'];
type ColorKey = keyof Colors;

const C = RENDER_DEFAULTS.contrast;

/** Text colour pairs that every theme must meet. Foreground, background, minimum ratio. */
export const CONTRAST_PAIRS: readonly (readonly [ColorKey, ColorKey, number])[] = [
  ['ink', 'bg', C.text],
  ['ink', 'surface', C.text],
  ['muted', 'bg', C.secondary],
  ['muted', 'surface', C.secondary],
  ['accent', 'bg', C.accent],
  ['accent', 'surface', C.accent],
  ['accentAlt', 'bg', C.large],
  ['good', 'surface', C.secondary],
  ['bad', 'surface', C.secondary],
  ['dim', 'bg', C.large],
];

/** The contrast of one text and background pair. */
export interface ContrastResult {
  readonly pair: string;
  readonly ratio: number;
  readonly min: number;
  readonly passes: boolean;
}

/** WCAG ratios for all required pairs of one colour set. Transparent colours are laid over `bg`. */
export function checkContrast(colors: Colors): ContrastResult[] {
  const bg = parseColor(colors.bg);
  return CONTRAST_PAIRS.flatMap(([fg, back, min]) => {
    const f = parseColor(colors[fg]);
    const b = parseColor(colors[back]);
    if (f === undefined || b === undefined || bg === undefined) return [];
    const ratio = contrastRatio(over(f, over(b, bg)), over(b, bg));
    return [{ pair: `${fg} on ${back}`, ratio, min, passes: ratio >= min }];
  });
}

/** The colour that reads best on top of `accent`, chosen from the theme's own bg and ink. */
export function onAccent(colors: Colors): string {
  const accent = parseColor(colors.accent);
  const bg = parseColor(colors.bg);
  const ink = parseColor(colors.ink);
  if (accent === undefined || bg === undefined || ink === undefined) return colors.bg;
  return contrastRatio(bg, accent) >= contrastRatio(ink, accent) ? colors.bg : colors.ink;
}
