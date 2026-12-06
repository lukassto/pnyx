// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';

export interface GridLayout {
  readonly cols: number;
  readonly rows: number;
  /** Thumbnail width and height in px. */
  readonly cellW: number;
  readonly cellH: number;
}

/** Pick the column count that gives the largest thumbnails inside the viewport. */
export function gridLayout(
  count: number,
  vw: number,
  vh: number,
  aspect: number,
  /** Height under each thumbnail that holds its caption, in px. */
  captionPx = 0,
): GridLayout {
  const { gapPx, padPx, minThumbPx } = DEFAULTS.overview;
  const n = Math.max(1, count);
  let best: GridLayout = { cols: 1, rows: n, cellW: minThumbPx, cellH: minThumbPx / aspect };
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const w = (vw - padPx * 2 - gapPx * (cols - 1)) / cols;
    const h = (vh - padPx * 2 - gapPx * (rows - 1)) / rows - captionPx;
    const cellW = Math.max(minThumbPx, Math.min(w, h * aspect));
    if (cellW > best.cellW || cols === 1) best = { cols, rows, cellW, cellH: cellW / aspect };
  }
  return best;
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
