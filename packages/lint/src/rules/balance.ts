// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { stageLimits, THRESHOLDS } from '../config/thresholds';
import type { Rule } from '../types';
import { contentTexts, finding, perSlide } from './finding';
import { round, union } from './geometry';

const has = (list: readonly string[], type: string): boolean => list.includes(type);

export const density: Rule = {
  id: 'density',
  code: 'E_LINT_TOO_DENSE',
  severity: 'warning',
  tags: ['browser'],
  summary: 'Text covers more than 35 percent of the slide.',
  rationale:
    'A slide full of text is read instead of listened to. The share is the area of all words against the stage.',
  fix: 'Split the slide or move detail into the notes.',
  check: (m) =>
    perSlide(m, (slide) => {
      const share =
        contentTexts(slide).reduce((sum, t) => sum + t.area, 0) / (m.stage.w * m.stage.h);
      return share > THRESHOLDS.density.maxTextShare
        ? [
            finding(slide, `#s-${slide.id}`, {
              measured: round(share * 100),
              limit: THRESHOLDS.density.maxTextShare * 100,
            }),
          ]
        : [];
    }),
};

/** Warns when a slide leaves most of its stage empty. */
export const fill: Rule = {
  id: 'fill',
  code: 'E_LINT_LOW_FILL',
  severity: 'warning',
  tags: ['browser'],
  summary: 'Content is less than 65 percent as tall as the safe area.',
  rationale:
    'The width follows from the layout, so the height of the content is what shows. A small block in a big empty slide looks unfinished. Statements, titles and quotes are exempt because white space is their design.',
  fix: 'Use a layout that fits the amount of content or add a visual.',
  check: (m) =>
    perSlide(m, (slide) => {
      if (has(THRESHOLDS.sparseTypes, slide.type)) return [];
      const box = union([
        ...contentTexts(slide).map((t) => t.box),
        ...slide.images.map((i) => i.box),
        ...slide.cards.map((c) => c.box),
        ...(slide.graphics ?? []).map((g) => g.box),
      ]);
      if (box === undefined) return [];
      const safeH = m.stage.h - 2 * stageLimits(m.stage).safeY;
      const share = Math.min(1, box.h / safeH);
      return share < THRESHOLDS.fill.minShare
        ? [
            finding(slide, `#s-${slide.id}`, {
              measured: round(share * 100),
              limit: THRESHOLDS.fill.minShare * 100,
            }),
          ]
        : [];
    }),
};

export const columnBalance: Rule = {
  id: 'column-balance',
  code: 'E_LINT_COLUMN_IMBALANCE',
  severity: 'warning',
  tags: ['browser'],
  summary: 'The shortest column is less than 60 percent of the tallest.',
  rationale: 'Columns of very different height leave a hole and make the slide lopsided.',
  fix: 'Balance the content of the columns.',
  check: (m) =>
    perSlide(m, (slide) => {
      const heights = slide.columns.map((c) => c.box.h);
      if (heights.length < 2) return [];
      const share = Math.min(...heights) / Math.max(...heights);
      return share < THRESHOLDS.columnBalance.minShare
        ? [
            finding(slide, slide.columns[0]?.sel ?? `#s-${slide.id}`, {
              measured: round(share * 100),
              limit: THRESHOLDS.columnBalance.minShare * 100,
            }),
          ]
        : [];
    }),
};
