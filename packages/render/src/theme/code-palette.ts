// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Theme } from '@pnyx/core';
import { contrastRatio, over, parseColor, toOklch } from './color';
import type { Rgba } from './color';

type Colors = Theme['colors'];

/** The colours of a code panel: its ground, the line highlight and one colour per token kind. */
export interface CodePalette {
  readonly bg: Rgba;
  /** The ground of a highlighted line: the accent laid thinly over `bg`. */
  readonly hl: Rgba;
  readonly tokens: Readonly<Record<CodeTokenRole, Rgba>>;
}

/** Token roles with a colour of their own. Their CSS names are `--pnx-code-<role>`. */
export type CodeTokenRole =
  'plain' | 'key' | 'string' | 'number' | 'keyword' | 'type' | 'fn' | 'comment' | 'punct';

/**
 * WCAG minimum per role against the panel and the highlighted line. Code is set below 24 px, so
 * the browser lint asks 4.5:1 of every token, comments and punctuation included.
 */
export const CODE_CONTRAST: Readonly<Record<CodeTokenRole, number>> = {
  plain: 4.5,
  key: 4.5,
  string: 4.5,
  number: 4.5,
  keyword: 4.5,
  type: 4.5,
  fn: 4.5,
  comment: 4.5,
  punct: 4.5,
};

/** Headroom above each minimum, so rounding in the OKLCH output never drops below it. */
const MARGIN = 0.15;

/** Share of the accent in a highlighted line, matched by the layout CSS of `code`. */
const CODE_HL_SHARE = 0.14;
/** How far a dark panel sinks below the slide ground, towards black. */
const DARK_SINK = 0.32;
/** Step of the walk towards the far pole when a colour lacks contrast. */
const STEP = 0.05;

const BLACK: Rgba = { r: 0, g: 0, b: 0, a: 1 };
const WHITE: Rgba = { r: 255, g: 255, b: 255, a: 1 };

/** `a` mixed with `b` in sRGB, `t` being the share of `b`, as CSS `color-mix(in srgb)` does. */
export const mix = (a: Rgba, b: Rgba, t: number): Rgba => ({
  r: a.r + (b.r - a.r) * t,
  g: a.g + (b.g - a.g) * t,
  b: a.b + (b.b - a.b) * t,
  a: 1,
});

/**
 * Walks `color` towards the pole that contrasts most with the grounds until it reaches `min`
 * on all of them. The pole is black or white, so the walk always ends.
 */
function ensure(color: Rgba, grounds: readonly Rgba[], min: number): Rgba {
  const worst = (c: Rgba): number => Math.min(...grounds.map((g) => contrastRatio(c, g)));
  const first = grounds[0] ?? BLACK;
  const pole = contrastRatio(WHITE, first) >= contrastRatio(BLACK, first) ? WHITE : BLACK;
  let out = color;
  for (let t = STEP; worst(out) < min && t <= 1; t += STEP) out = mix(color, pole, t);
  return worst(out) < min ? pole : out;
}

const solid = (value: string, base: Rgba): Rgba => over(parseColor(value) ?? base, base);

/**
 * Derives the code colours from the theme's own tokens, so a panel never brings a second accent:
 * keys in the accent, values in ink, keywords and functions as accent tints, strings from `good` and `muted`,
 * comments and punctuation from `muted` and `dim`. Each is then pushed to its contrast minimum.
 * A dark slide gets a panel sunk below its ground, a light slide a panel on its ground.
 */
export function codePalette(colors: Colors): CodePalette {
  const slide = solid(colors.bg, WHITE);
  const dark = contrastRatio(slide, WHITE) > contrastRatio(slide, BLACK);
  const bg = dark ? mix(slide, BLACK, DARK_SINK) : slide;
  const at = (value: string): Rgba => solid(value, bg);
  const ink = at(colors.ink);
  const accent = at(colors.accent);
  const hl = mix(bg, accent, CODE_HL_SHARE);
  const raw: Record<CodeTokenRole, Rgba> = {
    plain: ink,
    key: accent,
    string: mix(at(colors.good), at(colors.muted), 0.3),
    number: ink,
    keyword: accent,
    type: mix(accent, ink, 0.5),
    fn: mix(accent, ink, 0.3),
    comment: at(colors.muted),
    punct: at(colors.dim),
  };
  const tokens = Object.fromEntries(
    Object.entries(raw).map(([role, color]) => [
      role,
      ensure(color, [bg, hl], CODE_CONTRAST[role as CodeTokenRole] + MARGIN),
    ]),
  ) as Record<CodeTokenRole, Rgba>;
  return { bg, hl, tokens };
}

/** The palette as custom properties: `--pnx-code-bg` and one `--pnx-code-<role>` per role. */
export function codePaletteCss(colors: Colors): string {
  const palette = codePalette(colors);
  return [
    `--pnx-code-bg:${toOklch(palette.bg)}`,
    ...Object.entries(palette.tokens).map(
      ([role, color]) => `--pnx-code-${role}:${toOklch(color)}`,
    ),
  ].join(';');
}
