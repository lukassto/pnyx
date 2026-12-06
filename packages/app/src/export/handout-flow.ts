// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_DEFAULTS } from '../config/defaults';
import type { HandoutInput } from '../ports';
import { heading } from './handout-blocks';
import { contentBox } from './handout-geometry';
import type { PlannedPage } from './handout-items';
import { fitText, wrapText } from './text-wrap';
import type { Measure } from './text-wrap';

const H = APP_DEFAULTS.handout;

/** The layout `notes-only`: slide headings and notes as one text that runs over as many pages as it needs. */
export function flow(input: HandoutInput, measure: Measure): PlannedPage[] {
  const box = contentBox(input.paper);
  const size = H.notesPt.max;
  const step = size * H.lineGap;
  const pages: PlannedPage[] = [{ items: [] }];
  let y = box.y;
  const current = (): PlannedPage => pages[pages.length - 1] ?? { items: [] };
  const room = (lines: number): boolean => y + lines * step <= box.y + box.h;
  for (const slide of input.slides) {
    const body =
      slide.notes.trim() === ''
        ? [input.labels.noNotes]
        : wrapText(slide.notes.trim(), box.w, size, measure);
    if (!room(1 + Math.min(2, body.length)) && y > box.y) {
      pages.push({ items: [] });
      y = box.y;
    }
    current().items.push({
      kind: 'text',
      x: box.x,
      y: y + H.titlePt,
      size: H.titlePt,
      bold: true,
      tone: 'ink',
      text: fitText(heading(slide), box.w, H.titlePt, measure),
    });
    y += H.titlePt * H.lineGap + 2;
    for (const line of body) {
      if (!room(1)) {
        pages.push({ items: [] });
        y = box.y;
      }
      current().items.push({
        kind: 'text',
        x: box.x,
        y: y + size,
        size,
        text: line,
        tone: slide.notes.trim() === '' ? 'muted' : 'ink',
      });
      y += step;
    }
    y += H.gap;
  }
  return pages;
}
