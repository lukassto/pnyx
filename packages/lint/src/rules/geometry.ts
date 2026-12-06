// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { THRESHOLDS } from '../config/thresholds';
import type { Box, TextBlock } from '../types';

/** Rounds to `digits` decimals. */
export const round = (value: number, digits = 1): number => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};

/** The box of the glyphs: the range rectangles reach above and below the letters. */
export function inkBox(text: TextBlock): Box {
  const inset = text.fontSize * THRESHOLDS.ink.inset;
  return {
    x: text.box.x,
    y: text.box.y + inset,
    w: text.box.w,
    h: Math.max(0, text.box.h - 2 * inset),
  };
}

/** The x of the right edge. */
export const right = (box: Box): number => box.x + box.w;
/** The y of the bottom edge. */
export const bottom = (box: Box): number => box.y + box.h;

/** The smallest box around all given boxes. */
export function union(boxes: readonly Box[]): Box | undefined {
  if (boxes.length === 0) return undefined;
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  return {
    x,
    y,
    w: Math.max(...boxes.map(right)) - x,
    h: Math.max(...boxes.map(bottom)) - y,
  };
}
