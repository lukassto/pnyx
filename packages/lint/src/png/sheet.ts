// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { THRESHOLDS } from '../config/thresholds';
import { decodePng, encodePng } from './codec';
import type { Raster } from './codec';

export interface SheetLayout {
  /** Thumbnails per row. Default: the square root of the count, rounded up. */
  readonly columns?: number;
  /** Width of one thumbnail in px. */
  readonly cellWidth?: number;
  readonly gap?: number;
  /** Background colour of the gaps as `[r, g, b]`. */
  readonly background?: readonly [number, number, number];
}

const DEFAULT_CELL = 480;
const DEFAULT_GAP = 16;
const DEFAULT_BACKGROUND = [24, 24, 28] as const;

/** Scales a raster to `width` with a box filter, which is exact for integer ratios and stable. */
export function scaleTo(source: Raster, width: number): Raster {
  const height = Math.max(1, Math.round((source.height * width) / source.width));
  const data = new Uint8Array(width * height * 4);
  const kx = source.width / width;
  const ky = source.height / height;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const sums = [0, 0, 0, 0];
      let count = 0;
      for (
        let sy = Math.floor(y * ky);
        sy < Math.min(source.height, Math.ceil((y + 1) * ky));
        sy += 1
      ) {
        for (
          let sx = Math.floor(x * kx);
          sx < Math.min(source.width, Math.ceil((x + 1) * kx));
          sx += 1
        ) {
          const at = (sy * source.width + sx) * 4;
          for (let c = 0; c < 4; c += 1) sums[c] = (sums[c] ?? 0) + (source.data[at + c] ?? 0);
          count += 1;
        }
      }
      for (let c = 0; c < 4; c += 1)
        data[(y * width + x) * 4 + c] = Math.round((sums[c] ?? 0) / Math.max(1, count));
    }
  }
  return { width, height, data };
}

/** Puts PNG screenshots in reading order on one sheet. Pure Node, so the bytes are reproducible. */
export function composeSheet(pngs: readonly Uint8Array[], layout: SheetLayout = {}): Uint8Array {
  const cell = layout.cellWidth ?? DEFAULT_CELL;
  const gap = layout.gap ?? DEFAULT_GAP;
  const bg = layout.background ?? DEFAULT_BACKGROUND;
  const thumbs = pngs.flatMap((png) => {
    const raster = decodePng(png);
    return raster === undefined ? [] : [scaleTo(raster, cell)];
  });
  const columns = Math.max(1, layout.columns ?? Math.ceil(Math.sqrt(thumbs.length)));
  const rows = Math.max(1, Math.ceil(thumbs.length / columns));
  const cellHeight = Math.max(
    1,
    ...thumbs.map((t) => t.height),
    Math.round((cell * THRESHOLDS.stage.height) / THRESHOLDS.stage.width),
  );
  const width = columns * cell + (columns + 1) * gap;
  const height = rows * cellHeight + (rows + 1) * gap;
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i += 1) data.set([bg[0], bg[1], bg[2], 255], i * 4);
  thumbs.forEach((thumb, index) => {
    const left = gap + (index % columns) * (cell + gap);
    const top = gap + Math.floor(index / columns) * (cellHeight + gap);
    for (let y = 0; y < thumb.height; y += 1) {
      const row = thumb.data.subarray(y * cell * 4, (y + 1) * cell * 4);
      data.set(row, ((top + y) * width + left) * 4);
    }
  });
  return encodePng({ width, height, data });
}
