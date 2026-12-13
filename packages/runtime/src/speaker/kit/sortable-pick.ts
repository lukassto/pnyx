// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Box } from './host';

/** How the items of a sortable flow. */
export type SortAxis = 'x' | 'y' | 'grid';

/** A drop target found under the pointer: the zone and the index in it. */
export interface SortTarget {
  readonly z: HTMLElement;
  readonly idx: number;
  readonly its: readonly HTMLElement[];
}

/** Distance from a point to a rectangle, 0 inside. */
export function distance(r: DOMRect, x: number, y: number): number {
  const dx = Math.max(r.left - x, 0, x - r.right);
  const dy = Math.max(r.top - y, 0, y - r.bottom);
  return Math.hypot(dx, dy);
}

/** The index before which an item dropped at (x, y) goes, among item rectangles in order. */
export function insertIndex(
  rects: readonly DOMRect[],
  x: number,
  y: number,
  axis: SortAxis,
): number {
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i]!;
    if (axis === 'y') {
      if (y < r.top + r.height / 2) return i;
    } else if (axis === 'grid') {
      if (y < r.top) return i;
      if (y <= r.bottom && x < r.left + r.width / 2) return i;
    } else if (x < r.left + r.width / 2) return i;
  }
  return rects.length;
}

/** The nearest zone within `pad` (or any, with `nearest`) and the index in it. */
export function pickTarget(
  zones: readonly HTMLElement[],
  item: HTMLElement,
  sel: string,
  at: { x: number; y: number; pad: number; nearest: boolean; axis: SortAxis },
): SortTarget | null {
  let best: HTMLElement | null = null;
  let bd = Infinity;
  for (const z of zones) {
    const d = distance(z.getBoundingClientRect(), at.x, at.y);
    if (d < bd) {
      bd = d;
      best = z;
    }
  }
  if (!best || (bd > at.pad && !at.nearest)) return null;
  const its = [...best.children].filter(
    (c): c is HTMLElement =>
      c instanceof HTMLElement && c.matches(sel) && c !== item && c.getClientRects().length > 0,
  );
  const idx = insertIndex(
    its.map((c) => c.getBoundingClientRect()),
    at.x,
    at.y,
    at.axis,
  );
  return { z: best, idx, its };
}

/** Where the insertion line goes for a target, in app pixels. */
export function lineBox(t: SortTarget, zr: Box, rel: (n: Element) => Box, axis: SortAxis): Box {
  const vertical = axis !== 'y';
  if (!t.its.length)
    return vertical
      ? { x: zr.x + 6, y: zr.y + 4, w: 3, h: Math.max(20, zr.h - 8) }
      : { x: zr.x + 8, y: zr.y + 28, w: zr.w - 16, h: 3 };
  const before = t.idx < t.its.length;
  const ref = rel((before ? t.its[t.idx] : t.its.at(-1))!);
  return vertical
    ? { x: before ? ref.x - 4 : ref.x + ref.w + 1, y: ref.y, w: 3, h: ref.h }
    : { x: ref.x, y: before ? ref.y - 4 : ref.y + ref.h + 1, w: ref.w, h: 3 };
}
