// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type { Mark } from './state';

export interface Rect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

/**
 * A client point as 0..1 coordinates of the stage. The rectangle must be the stage itself after
 * its scale transform (not the zoomed viewport, which has letterbox), so a pin sits on the same
 * spot of the slide on every page whatever the window size.
 */
export function normalise(rect: Rect, clientX: number, clientY: number): [number, number] {
  return [
    clamp01((clientX - rect.left) / (rect.width || 1)),
    clamp01((clientY - rect.top) / (rect.height || 1)),
  ];
}

/** Smallest positive number no visible mark uses, so deleting mark 2 frees 2 for the next one. */
export function nextNumber(marks: readonly Pick<Mark, 'n'>[]): number {
  const used = new Set(marks.map((m) => m.n));
  let n = 1;
  while (used.has(n)) n++;
  return Math.min(n, DEFAULTS.marks.maxNumber);
}

/** Whether a drag from a to b is long enough to be a box and not a shaky click. */
export const isDrag = (a: readonly [number, number], b: readonly [number, number]): boolean =>
  Math.hypot(b[0] - a[0], b[1] - a[1]) >= DEFAULTS.markMinDrag;

/** How near a pin the eraser has to come, as a share of the slide width. */
const PIN_REACH = 0.03;

/** The marks the eraser touches at a point: a pin near it, or a box around it. Coordinates are 0 to 1. */
export function marksAt<
  M extends { kind: 'pin' | 'box'; x: number; y: number; x2: number; y2: number },
>(marks: readonly M[], x: number, y: number): M[] {
  return marks.filter((m) =>
    m.kind === 'pin'
      ? Math.hypot(m.x - x, m.y - y) <= PIN_REACH
      : x >= Math.min(m.x, m.x2) &&
        x <= Math.max(m.x, m.x2) &&
        y >= Math.min(m.y, m.y2) &&
        y <= Math.max(m.y, m.y2),
  );
}
