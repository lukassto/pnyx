// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Box } from '../types';

export interface LineInfo {
  readonly lines: number;
  /** Words on the last line. */
  readonly lastLineWords: number;
  readonly box: Box;
}

/**
 * Groups word rectangles into lines. A word starts a new line when its centre lies more than half
 * a line height below the centre of the current line, so an inline chip with a slightly
 * different baseline stays on its line. The rectangles are in reading order.
 */
export function analyseLines(words: readonly Box[]): LineInfo {
  if (words.length === 0) return { lines: 0, lastLineWords: 0, box: { x: 0, y: 0, w: 0, h: 0 } };
  let lines = 0;
  let centre = Number.NEGATIVE_INFINITY;
  let lastLineWords = 0;
  let left = Number.POSITIVE_INFINITY;
  let top = Number.POSITIVE_INFINITY;
  let right = Number.NEGATIVE_INFINITY;
  let bottom = Number.NEGATIVE_INFINITY;
  for (const word of words) {
    const middle = word.y + word.h / 2;
    if (middle - centre > word.h / 2) {
      lines += 1;
      lastLineWords = 0;
      centre = middle;
    }
    lastLineWords += 1;
    left = Math.min(left, word.x);
    top = Math.min(top, word.y);
    right = Math.max(right, word.x + word.w);
    bottom = Math.max(bottom, word.y + word.h);
  }
  return { lines, lastLineWords, box: { x: left, y: top, w: right - left, h: bottom - top } };
}

/** Overlap area in px squared of two boxes. */
export function overlapArea(a: Box, b: Box): number {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}
