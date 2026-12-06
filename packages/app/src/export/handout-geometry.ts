// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_DEFAULTS } from '../config/defaults';

const H = APP_DEFAULTS.handout;

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export type Paper = keyof typeof H.papers;

export const pageSize = (paper: Paper): { w: number; h: number } => H.papers[paper];

/** The area between the header and the footer. The origin is the top left corner of the page. */
export function contentBox(paper: Paper): Rect {
  const { w, h } = pageSize(paper);
  return {
    x: H.margin,
    y: H.margin + H.headerHeight,
    w: w - 2 * H.margin,
    h: h - 2 * H.margin - H.headerHeight - H.footerHeight,
  };
}

/** `count` equal rows one above the other. */
export function rowCells(box: Rect, count: number, gap = H.gap): Rect[] {
  const h = (box.h - gap * (count - 1)) / count;
  return Array.from({ length: count }, (_, i) => ({
    x: box.x,
    y: box.y + i * (h + gap),
    w: box.w,
    h,
  }));
}

/** Columns for a number of slides on a page of the grid layout: one column up to 3, else two. */
const gridColumns = (perPage: number): number => (perPage > 3 ? 2 : 1);

/** Cells of a grid, filled row by row. */
export function gridCells(box: Rect, perPage: number, gap = H.gap): Rect[] {
  const cols = gridColumns(perPage);
  const rows = Math.ceil(perPage / cols);
  const w = (box.w - gap * (cols - 1)) / cols;
  const h = (box.h - gap * (rows - 1)) / rows;
  return Array.from({ length: perPage }, (_, i) => ({
    x: box.x + (i % cols) * (w + gap),
    y: box.y + Math.floor(i / cols) * (h + gap),
    w,
    h,
  }));
}

/** The largest rectangle of an aspect ratio (width over height) that fits the area, at its top left. */
export function fitAspect(area: Pick<Rect, 'x' | 'y' | 'w' | 'h'>, aspect: number): Rect {
  const w = Math.min(area.w, area.h * aspect);
  return { x: area.x, y: area.y, w, h: w / aspect };
}
