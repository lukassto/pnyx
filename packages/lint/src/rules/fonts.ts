// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { THRESHOLDS } from '../config/thresholds';
import type { Rule } from '../types';
import { contentTexts, finding, perSlide } from './finding';

const T = THRESHOLDS;

export const fontFamilies: Rule = {
  id: 'font-families',
  code: 'E_LINT_TOO_MANY_FONTS',
  severity: 'warning',
  tags: ['browser'],
  summary: 'A slide uses more than two font families.',
  rationale:
    'Two families, one for headings and one for text, are enough. A monospace font for code does not count.',
  fix: 'Use the heading and the body font of the theme only.',
  check: (m) =>
    perSlide(m, (slide) => {
      const families = new Set(
        slide.texts.filter((t) => !/monospace/i.test(t.family)).map((t) => firstFamily(t.family)),
      );
      return families.size > T.families
        ? [finding(slide, `#s-${slide.id}`, { measured: families.size, limit: T.families })]
        : [];
    }),
};

export const fontSizes: Rule = {
  id: 'font-sizes',
  code: 'E_LINT_TOO_MANY_SIZES',
  severity: 'warning',
  tags: ['browser'],
  summary: 'A slide uses more than three font sizes.',
  rationale: 'A short type scale gives a clear hierarchy. More sizes look uneven.',
  fix: 'Remove text that needs its own size or split the slide.',
  check: (m) =>
    perSlide(m, (slide) => {
      // Sizes within two pixels of each other are one size, such as 24 and 26 px labels.
      const sizes = contentTexts(slide)
        .filter((t) => !t.code)
        .map((t) => t.fontSize)
        .sort((a, b) => a - b)
        .reduce<number[]>(
          (steps, size) =>
            size - (steps.at(-1) ?? Number.NEGATIVE_INFINITY) > T.font.sizeTolerance
              ? [...steps, size]
              : steps,
          [],
        );
      return sizes.length > T.sizes
        ? [finding(slide, `#s-${slide.id}`, { measured: sizes.length, limit: T.sizes })]
        : [];
    }),
};

/** The first family of a CSS font stack, without quotes. */
function firstFamily(stack: string): string {
  return (stack.split(',')[0] ?? '').trim().replace(/^["']|["']$/g, '');
}
