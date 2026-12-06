// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { THRESHOLDS } from '../config/thresholds';
import type { Finding, Part, Rule, SlideMeasure } from '../types';
import { finding, perSlide, numberOf } from './finding';
import { round } from './geometry';

const A = THRESHOLDS.alignment;

/** Distance of a value to the nearest multiple of `step`. */
export const gridOffset = (value: number, step: number): number => {
  const rest = Math.abs(value) % step;
  return Math.min(rest, step - rest);
};

const titleX = (slide: SlideMeasure): number | undefined => {
  const title = slide.texts.find((t) => t.role === 'title');
  if (title === undefined) return undefined;
  return title.align === 'center' ? title.box.x + title.box.w / 2 : title.box.x;
};

export const titlePosition: Rule = {
  id: 'title-position',
  code: 'E_LINT_TITLE_MISALIGNED',
  severity: 'warning',
  tags: ['browser'],
  summary: 'The title starts at another x position than on slides of the same type.',
  rationale: 'A title that jumps between slides looks careless. Slides of one type share a layout.',
  fix: 'Use the same layout settings for slides of one type.',
  check: (m) => {
    const out: Finding[] = [];
    const types = new Set(m.slides.map((s) => s.type));
    for (const type of types) {
      const group = m.slides.filter((s) => s.type === type && titleX(s) !== undefined);
      const first = group[0];
      if (group.length < 2 || first === undefined) continue;
      const base = titleX(first) ?? 0;
      for (const slide of group.slice(1)) {
        const diff = Math.abs((titleX(slide) ?? 0) - base);
        if (diff > A.titleX) {
          out.push(
            finding(slide, `#s-${slide.id} h1, #s-${slide.id} h2`, {
              measured: round(diff),
              limit: numberOf(first),
            }),
          );
        }
      }
    }
    return out;
  },
};

export const gridSnap: Rule = {
  id: 'grid-snap',
  code: 'E_LINT_OFF_GRID',
  severity: 'warning',
  tags: ['browser'],
  summary: 'The first card or column of a row, or an image, starts off the 8 px grid.',
  rationale:
    'Items that follow each other are spaced by the layout, so only the start of a row can show a misaligned container. A start on the grid makes slides of one deck line up.',
  fix: 'Use spacing and sizes that are multiples of 8 px.',
  check: (m) =>
    perSlide(m, (slide) => {
      const rows = new Map<number, Part>();
      for (const part of [...slide.cards, ...slide.columns]) {
        const row = Math.round(part.box.y / A.grid);
        const first = rows.get(row);
        if (first === undefined || part.box.x < first.box.x) rows.set(row, part);
      }
      // A picture inside a column or card follows that container, whose row start is judged above.
      const parts = [...slide.cards, ...slide.columns];
      const inside = (b: Part['box']): boolean =>
        parts.some(
          (p) =>
            b.x >= p.box.x - 1 &&
            b.y >= p.box.y - 1 &&
            b.x + b.w <= p.box.x + p.box.w + 1 &&
            b.y + b.h <= p.box.y + p.box.h + 1,
        );
      const items = [
        ...rows.values(),
        ...slide.images.filter((i) => !inside(i.box)).map((i) => ({ sel: i.sel, box: i.box })),
      ];
      return items.flatMap(({ sel, box }) => {
        const off = gridOffset(box.x, A.grid);
        return off > A.gridTolerance
          ? [finding(slide, sel, { measured: round(off), limit: A.grid })]
          : [];
      });
    }),
};

export const cardHeight: Rule = {
  id: 'card-height',
  code: 'E_LINT_CARD_HEIGHT',
  severity: 'warning',
  tags: ['browser'],
  summary: 'Cards in one row have different heights.',
  rationale: 'Equal heights make a row read as a set. Unequal cards suggest unequal importance.',
  fix: 'Give the cards a similar amount of text or use the layout that equalises them.',
  check: (m) =>
    perSlide(m, (slide) => {
      const rows = new Map<number, number[]>();
      for (const card of slide.cards) {
        const key = Math.round(card.box.y / 8);
        rows.set(key, [...(rows.get(key) ?? []), card.box.h]);
      }
      const diffs = [...rows.values()]
        .filter((heights) => heights.length > 1)
        .map((heights) => Math.max(...heights) - Math.min(...heights));
      const worst = Math.max(0, ...diffs);
      return worst > A.equalHeight
        ? [finding(slide, slide.cards[0]?.sel ?? `#s-${slide.id}`, { measured: round(worst) })]
        : [];
    }),
};
