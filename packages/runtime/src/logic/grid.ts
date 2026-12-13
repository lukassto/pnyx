// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';

export interface GridLayout {
  readonly cols: number;
  readonly rows: number;
  /** Thumbnail width and height in px. */
  readonly cellW: number;
  readonly cellH: number;
  /** Rows that are visible at once, the step of PageUp and PageDown. */
  readonly pageRows: number;
}

/**
 * Pick the column count that gives the largest thumbnails inside the viewport. When no count
 * keeps the thumbnails at a readable size, fit the width with the most columns that stay readable
 * and let the grid scroll vertically.
 */
export function gridLayout(
  count: number,
  vw: number,
  vh: number,
  aspect: number,
  /** Height under each thumbnail that holds its caption, in px. */
  captionPx = 0,
): GridLayout {
  const { gapPx, padPx, minThumbPx, scrollThumbPx, scrollbarPx } = DEFAULTS.overview;
  const n = Math.max(1, count);
  const widthFor = (width: number, cols: number): number =>
    (width - padPx * 2 - gapPx * (cols - 1)) / cols;
  const make = (cols: number, cellW: number): GridLayout => {
    const rowH = cellW / aspect + captionPx + gapPx;
    const pageRows = Math.max(1, Math.floor((vh - padPx * 2 + gapPx) / rowH));
    return { cols, rows: Math.ceil(n / cols), cellW, cellH: cellW / aspect, pageRows };
  };
  let best: GridLayout | null = null;
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const h = (vh - padPx * 2 - gapPx * (rows - 1)) / rows - captionPx;
    const cellW = Math.min(widthFor(vw, cols), h * aspect);
    if (cellW >= minThumbPx && (best === null || cellW > best.cellW)) best = make(cols, cellW);
  }
  if (best) return best;
  // The scrollbar of a scrolling grid takes width, which must not add a horizontal scrollbar.
  let cols = 1;
  while (cols < n && widthFor(vw - scrollbarPx, cols + 1) >= scrollThumbPx) cols++;
  return make(cols, Math.max(minThumbPx, widthFor(vw - scrollbarPx, cols)));
}

/** Move a selection in the grid; clamps at the edges. */
export function gridMove(
  index: number,
  dir: 'left' | 'right' | 'up' | 'down',
  cols: number,
  count: number,
): number {
  const delta = { left: -1, right: 1, up: -cols, down: cols }[dir];
  return Math.max(0, Math.min(count - 1, index + delta));
}

/** Keys that jump in the grid: to the ends, or by one visible page of rows. */
export type GridJumpKey = 'Home' | 'End' | 'PageUp' | 'PageDown';

/** Where Home, End, PageUp and PageDown move the selection; a page keeps the column. */
export function gridJump(
  index: number,
  key: GridJumpKey,
  cols: number,
  count: number,
  pageRows: number,
): number {
  const last = Math.max(0, count - 1);
  const step = cols * Math.max(1, pageRows);
  const target = { Home: 0, End: last, PageUp: index - step, PageDown: index + step }[key];
  return Math.max(0, Math.min(last, target));
}

/** Tab order inside the grid: one step forward or back, wrapping at the ends. */
export function gridCycle(index: number, back: boolean, count: number): number {
  const n = Math.max(1, count);
  return (index + (back ? -1 : 1) + n) % n;
}

const ARROWS = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
} as const;
const JUMPS: readonly string[] = ['Home', 'End', 'PageUp', 'PageDown'];

/** The selection after a navigation key, or null when the key does not navigate the grid. */
export function gridKey(
  index: number,
  key: string,
  grid: { cols: number; pageRows: number; count: number },
): number | null {
  if (Object.hasOwn(ARROWS, key))
    return gridMove(index, ARROWS[key as keyof typeof ARROWS], grid.cols, grid.count);
  if (JUMPS.includes(key))
    return gridJump(index, key as GridJumpKey, grid.cols, grid.count, grid.pageRows);
  return null;
}
