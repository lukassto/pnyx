// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { parseRgba, requiredContrast, worstContrast } from '../color/contrast';
import type { Rgb } from '../color/contrast';
import type { Finding, Rule } from '../types';
import { contentTexts, finding, perSlide } from './finding';
import { round } from './geometry';

/** The backgrounds a text block is judged against: sampled pixels, or the computed fallback. */
function backgrounds(sampled: readonly Rgb[] | undefined, fallback: string): readonly Rgb[] {
  if (sampled !== undefined && sampled.length > 0) return sampled;
  const parsed = parseRgba(fallback);
  return parsed !== undefined && parsed.a > 0 ? [parsed.rgb] : [];
}

export const contrast: Rule = {
  id: 'contrast',
  code: 'E_LINT_LOW_CONTRAST',
  severity: 'error',
  tags: ['browser'],
  summary: 'Text has too little contrast against what is behind it.',
  rationale:
    'WCAG asks for 4.5:1 for normal text and 3:1 for large text (24 px, or 18.66 px bold). The check samples the rendered pixels behind the text, so gradients and images count at their worst point.',
  fix: 'Use a theme colour with more contrast or put the text on a plain surface.',
  check: (m) =>
    perSlide(m, (slide) =>
      contentTexts(slide).flatMap((t): Finding[] => {
        const need = requiredContrast(t.fontSize, t.weight);
        const ratios = t.colors.flatMap((css, i) => {
          const color = parseRgba(css);
          const bgs = backgrounds(t.samples?.[i], t.bg);
          // Fully transparent fill means gradient text, which this method cannot judge.
          return color === undefined || color.a === 0 || bgs.length === 0
            ? []
            : [worstContrast(color, t.opacity, bgs)];
        });
        const worst = Math.min(...ratios);
        return ratios.length > 0 && worst < need
          ? [finding(slide, t.sel, { measured: round(worst, 2), limit: need })]
          : [];
      }),
    ),
};

const key = (css: string): string | undefined => {
  const color = parseRgba(css);
  return color === undefined || color.a === 0 ? undefined : color.rgb.map(Math.round).join(',');
};

export const tokenColours: Rule = {
  id: 'token-colours',
  code: 'E_LINT_OFF_TOKEN_COLOR',
  severity: 'warning',
  tags: ['browser'],
  summary: 'Text uses a colour that is not a theme colour.',
  rationale:
    'A deck that keeps to the theme colours stays consistent and keeps its contrast when the theme changes.',
  fix: 'Use theme colours only. Syntax colours in code blocks are exempt.',
  check: (m) => {
    const tokens = new Set(m.tokens.map(key));
    if (tokens.size === 0) return [];
    return perSlide(m, (slide) =>
      [...new Set(slide.texts.filter((t) => !t.code).flatMap((t) => t.colors.map(key)))]
        .filter((rgb): rgb is string => rgb !== undefined && !tokens.has(rgb))
        .slice(0, 3)
        .map((rgb) => finding(slide, `#s-${slide.id}`, { measured: `rgb(${rgb})` })),
    );
  },
};
