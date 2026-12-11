// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/**
 * The ring of `flow: cycle`. Positions come from a closed table per step count, so no author value
 * ever places a card, and the arcs between neighbours are derived from those fixed points.
 */
export const RING = { w: 1600, h: 720, cx: 800, cy: 360 } as const;

interface Card {
  readonly x: number;
  readonly y: number;
}

interface RingTable {
  readonly cardW: number;
  readonly cardH: number;
  readonly cards: readonly Card[];
}

/** Card centres for three (triangle), four (square) and five (pentagon) steps, clockwise. */
const TABLE: Readonly<Record<3 | 4 | 5, RingTable>> = {
  3: {
    cardW: 440,
    cardH: 236,
    cards: [
      { x: 800, y: 132 },
      { x: 1240, y: 578 },
      { x: 360, y: 578 },
    ],
  },
  4: {
    cardW: 440,
    cardH: 236,
    cards: [
      { x: 430, y: 146 },
      { x: 1170, y: 146 },
      { x: 1170, y: 574 },
      { x: 430, y: 574 },
    ],
  },
  5: {
    cardW: 392,
    cardH: 218,
    cards: [
      { x: 800, y: 116 },
      { x: 1314, y: 318 },
      { x: 1104, y: 598 },
      { x: 496, y: 598 },
      { x: 286, y: 318 },
    ],
  },
};

/** Space between a card edge and the end of an arc. */
const MARGIN = 20;
/** How far a curved arc bows out from the straight chord, away from the ring centre. */
const BOW = 70;
const HEAD = 16;

/** One placed card in percent of the ring box. */
export interface PlacedCard {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** One connector: the path, its arrow head and the path the travelling dot follows. */
export interface Arc {
  readonly d: string;
  readonly head: string;
}

const r1 = (n: number): number => Math.round(n * 10) / 10;
const pct = (n: number, of: number): number => Math.round((n / of) * 10000) / 100;

/** The table for a step count, clamped to the three sizes that exist. */
function ringTable(count: number): RingTable {
  const size = Math.min(5, Math.max(3, Math.round(count))) as 3 | 4 | 5;
  return TABLE[size];
}

/** The cards of a ring as boxes in percent, ready for `left`, `top`, `width` and `height`. */
export function placeCards(count: number): PlacedCard[] {
  const t = ringTable(count);
  return t.cards.slice(0, count).map((c) => ({
    left: pct(c.x - t.cardW / 2, RING.w),
    top: pct(c.y - t.cardH / 2, RING.h),
    width: pct(t.cardW, RING.w),
    height: pct(t.cardH, RING.h),
  }));
}

/** Distance from a card centre to its edge (plus margin) along a direction. */
function toEdge(t: RingTable, dx: number, dy: number): number {
  const len = Math.hypot(dx, dy) || 1;
  const ux = Math.abs(dx / len);
  const uy = Math.abs(dy / len);
  const sx = ux === 0 ? Infinity : (t.cardW / 2 + MARGIN) / ux;
  const sy = uy === 0 ? Infinity : (t.cardH / 2 + MARGIN) / uy;
  return Math.min(sx, sy);
}

/** A point moved from `p` towards `q` by `dist`. */
function toward(p: Card, q: Card, dist: number): Card {
  const len = Math.hypot(q.x - p.x, q.y - p.y) || 1;
  return { x: p.x + ((q.x - p.x) / len) * dist, y: p.y + ((q.y - p.y) / len) * dist };
}

/** The control point of the arc from `a` to `b`: the chord midpoint pushed away from the centre. */
function bowOf(a: Card, b: Card, curved: boolean): Card {
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  if (!curved) return mid;
  const out = toward(mid, { x: RING.cx, y: RING.cy }, -BOW);
  return out;
}

/** The arrow head at `end`, pointing away from `from`. */
function headAt(end: Card, from: Card): string {
  const len = Math.hypot(end.x - from.x, end.y - from.y) || 1;
  const ux = (end.x - from.x) / len;
  const uy = (end.y - from.y) / len;
  const bx = end.x - ux * HEAD;
  const by = end.y - uy * HEAD;
  const px = -uy * HEAD * 0.6;
  const py = ux * HEAD * 0.6;
  return `M${r1(bx + px)} ${r1(by + py)}L${r1(end.x)} ${r1(end.y)}L${r1(bx - px)} ${r1(by - py)}`;
}

/** The connectors of a ring, one from each card to the next and from the last back to the first. */
export function ringArcs(count: number, curved: boolean): Arc[] {
  const t = ringTable(count);
  const cards = t.cards.slice(0, count);
  return cards.map((a, i) => {
    const b = cards[(i + 1) % cards.length] ?? a;
    const c0 = bowOf(a, b, curved);
    const start = toward(a, c0, toEdge(t, c0.x - a.x, c0.y - a.y));
    const end = toward(b, c0, toEdge(t, c0.x - b.x, c0.y - b.y));
    const c = bowOf(start, end, curved);
    return {
      d: `M${r1(start.x)} ${r1(start.y)}Q${r1(c.x)} ${r1(c.y)} ${r1(end.x)} ${r1(end.y)}`,
      head: headAt(end, c),
    };
  });
}
