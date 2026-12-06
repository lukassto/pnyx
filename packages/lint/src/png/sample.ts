// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Rgb } from '../color/contrast';
import type { Box } from '../types';
import type { Raster } from './codec';

/**
 * Pixel colours inside a box, on a regular grid of at most `limit` samples per axis. The box is
 * clipped to the image. A box outside the image gives no samples.
 */
export function samplePixels(image: Raster, box: Box, limit = 24): Rgb[] {
  const x0 = Math.max(0, Math.floor(box.x));
  const y0 = Math.max(0, Math.floor(box.y));
  const x1 = Math.min(image.width, Math.ceil(box.x + box.w));
  const y1 = Math.min(image.height, Math.ceil(box.y + box.h));
  if (x1 <= x0 || y1 <= y0) return [];
  const stepX = Math.max(1, Math.floor((x1 - x0) / limit));
  const stepY = Math.max(1, Math.floor((y1 - y0) / limit));
  const out: Rgb[] = [];
  for (let y = y0; y < y1; y += stepY) {
    for (let x = x0; x < x1; x += stepX) {
      const at = (y * image.width + x) * 4;
      out.push([image.data[at] ?? 0, image.data[at + 1] ?? 0, image.data[at + 2] ?? 0]);
    }
  }
  return out;
}
