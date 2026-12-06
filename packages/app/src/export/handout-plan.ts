// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_DEFAULTS } from '../config/defaults';
import type { HandoutInput } from '../ports';
import { chrome } from './handout-chrome';
import { fitBlock, heading, ruledLines, textLines, thumb } from './handout-blocks';
import type { Slide } from './handout-blocks';
import { flow } from './handout-flow';
import { contentBox, gridCells, rowCells } from './handout-geometry';
import type { Rect } from './handout-geometry';
import type { DrawItem, PlannedPage } from './handout-items';
import { fitText } from './text-wrap';
import type { Measure } from './text-wrap';

const H = APP_DEFAULTS.handout;
function noteRow(slide: Slide, index: number, cell: Rect, input: HandoutInput, measure: Measure) {
  const t = thumb(index, { ...cell, w: cell.w * H.thumbRatio }, input.aspect);
  const x = cell.x + t.box.w + H.gap;
  const w = cell.x + cell.w - x;
  const items: DrawItem[] = [
    ...t.items,
    {
      kind: 'text',
      x,
      y: cell.y + H.titlePt,
      size: H.titlePt,
      bold: true,
      tone: 'ink',
      text: fitText(heading(slide), w, H.titlePt, measure),
    },
  ];
  const top = cell.y + H.titlePt * H.lineGap + H.gap / 2;
  const room = { w, h: cell.y + cell.h - top };
  if (slide.notes.trim() === '')
    return {
      items: [...items, ...ruledLines(x, w, top, cell.y + cell.h, H.ruleLines)],
      cut: false,
    };
  const block = fitBlock(slide.notes.trim(), room, measure);
  return { items: [...items, ...textLines(block.lines, x, top, block.size)], cut: block.truncated };
}

function gridCell(slide: Slide, index: number, cell: Rect, input: HandoutInput, measure: Measure) {
  const t = thumb(index, { ...cell, h: cell.h * 0.62 }, input.aspect);
  const base = t.box.y + t.box.h + H.footerPt + 4;
  const caption: DrawItem = {
    kind: 'text',
    x: cell.x,
    y: base,
    size: H.footerPt,
    tone: 'muted',
    text: fitText(heading(slide), cell.w, H.footerPt, measure),
  };
  return [...t.items, caption, ...ruledLines(cell.x, t.box.w, base, cell.y + cell.h, H.ruleLines)];
}

/** Pages of a handout as drawing items, with header and footer. Pure: no fonts, no files. */
export function planHandout(
  input: HandoutInput,
  measure: Measure,
): { pages: PlannedPage[]; truncated: number } {
  let truncated = 0;
  let pages: PlannedPage[] = [];
  if (input.layout === 'notes-only') pages = flow(input, measure);
  else {
    const box = contentBox(input.paper);
    const cells =
      input.layout === 'grid' ? gridCells(box, input.perPage) : rowCells(box, input.perPage);
    for (let first = 0; first < input.slides.length; first += input.perPage) {
      const items: DrawItem[] = [];
      cells.forEach((cell, i) => {
        const slide = input.slides[first + i];
        if (slide === undefined) return;
        if (input.layout === 'grid')
          items.push(...gridCell(slide, first + i, cell, input, measure));
        else {
          const row = noteRow(slide, first + i, cell, input, measure);
          items.push(...row.items);
          if (row.cut) truncated += 1;
        }
      });
      pages.push({ items });
    }
  }
  if (pages.length === 0) pages.push({ items: [] });
  const total = pages.length;
  return {
    pages: pages.map((page, i) => ({
      items: [...chrome(input, i + 1, total, measure), ...page.items],
    })),
    truncated,
  };
}
