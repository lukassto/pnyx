// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Rect } from './place';

/** Clearance between an edge and a box it passes. */
export const CLEAR = 18;

/** The lines an orthogonal edge may run on: box sides with clearance, centres, gap middles. */
export interface Grid {
  readonly xs: readonly number[];
  readonly ys: readonly number[];
}

const unique = (values: readonly number[]): number[] =>
  [...new Set(values.map((v) => Math.round(v * 2) / 2))].sort((a, b) => a - b);

/** Adds the middle of every wide gap between neighbouring values, so edges can run centred. */
function withMiddles(values: readonly number[]): number[] {
  const sorted = unique(values);
  const out = [...sorted];
  for (let i = 1; i < sorted.length; i += 1) {
    const a = sorted[i - 1] ?? 0;
    const b = sorted[i] ?? 0;
    if (b - a > 2 * CLEAR) out.push((a + b) / 2);
  }
  return unique(out);
}

/** The routing grid of a set of boxes. */
export function buildGrid(rects: readonly Rect[], width: number, height: number): Grid {
  const xs: number[] = [-CLEAR * 2, width + CLEAR * 2];
  const ys: number[] = [-CLEAR * 2, height + CLEAR * 2];
  for (const r of rects) {
    xs.push(r.x - CLEAR, r.x, r.x + r.w / 2, r.x + r.w, r.x + r.w + CLEAR);
    ys.push(r.y - CLEAR, r.y, r.y + r.h / 2, r.y + r.h, r.y + r.h + CLEAR);
  }
  return { xs: withMiddles(xs), ys: withMiddles(ys) };
}

/** True when the point is inside `r` grown by `grow` on every side, borders excluded. */
export const inside = (r: Rect, x: number, y: number, grow: number): boolean =>
  x > r.x - grow && x < r.x + r.w + grow && y > r.y - grow && y < r.y + r.h + grow;

/** A min-heap of state numbers keyed by cost, for the path search. */
export class Heap {
  private readonly keys: number[] = [];
  private readonly items: number[] = [];

  get size(): number {
    return this.items.length;
  }

  push(item: number, key: number): void {
    this.items.push(item);
    this.keys.push(key);
    let i = this.items.length - 1;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if ((this.keys[up] ?? 0) <= key) break;
      this.swap(i, up);
      i = up;
    }
  }

  pop(): number | undefined {
    const top = this.items[0];
    const lastItem = this.items.pop();
    const lastKey = this.keys.pop();
    if (this.items.length === 0 || lastItem === undefined || lastKey === undefined) return top;
    this.items[0] = lastItem;
    this.keys[0] = lastKey;
    let i = 0;
    for (;;) {
      const l = 2 * i + 1;
      const r = l + 1;
      let m = i;
      if (l < this.keys.length && (this.keys[l] ?? 0) < (this.keys[m] ?? 0)) m = l;
      if (r < this.keys.length && (this.keys[r] ?? 0) < (this.keys[m] ?? 0)) m = r;
      if (m === i) return top;
      this.swap(i, m);
      i = m;
    }
  }

  private swap(a: number, b: number): void {
    const item = this.items[a] ?? 0;
    const key = this.keys[a] ?? 0;
    this.items[a] = this.items[b] ?? 0;
    this.keys[a] = this.keys[b] ?? 0;
    this.items[b] = item;
    this.keys[b] = key;
  }
}
