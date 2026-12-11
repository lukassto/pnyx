// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { Heap } from './grid';
import type { Grid } from './grid';
import type { Rect } from './place';

/** A point of a drawn edge. */
export interface Point {
  readonly x: number;
  readonly y: number;
}

/**
 * Costs of the path search, in px of length: a bend, a side that does not face the other end, and
 * the factor on a run that an edge with other ends already uses. A run that an edge with the same
 * start or end already uses is cheaper, so such edges bundle into one trunk. A head wants a
 * straight stem of `stem` px.
 */
export const COST = { bend: 70, side: 260, other: 3, bundle: 0.6, stem: 34 } as const;
export const DX = [1, 0, -1, 0] as const;
export const DY = [0, 1, 0, -1] as const;

/** Where an edge may leave or reach a box: the middle of a side. */
export interface Port extends Point {
  /** Outward direction, 0 right, 1 down, 2 left, 3 up. */
  readonly d: number;
}

const half = (v: number): number => Math.round(v * 2) / 2;

export const portsOf = (r: Rect): Port[] => [
  { x: half(r.x + r.w), y: half(r.y + r.h / 2), d: 0 },
  { x: half(r.x + r.w / 2), y: half(r.y + r.h), d: 1 },
  { x: half(r.x), y: half(r.y + r.h / 2), d: 2 },
  { x: half(r.x + r.w / 2), y: half(r.y), d: 3 },
];

/** The sides of `a` that face `b`. Boxes that overlap on both axes may use any side. */
function facing(a: Rect, b: Rect): Set<number> {
  const sides = new Set<number>();
  if (b.x >= a.x + a.w) sides.add(0);
  if (b.y >= a.y + a.h) sides.add(1);
  if (b.x + b.w <= a.x) sides.add(2);
  if (b.y + b.h <= a.y) sides.add(3);
  return sides.size === 0 ? new Set([0, 1, 2, 3]) : sides;
}

/** What the search may ask about the drawing. */
export interface Search {
  readonly grid: Grid;
  readonly free: (x: number, y: number) => boolean;
  /** The length factor of a run: higher where other edges run, lower along a sibling's trunk. */
  readonly shared: (key: string) => number;
}

const segKey = (i: number, j: number, ni: number, nj: number): string =>
  `${Math.min(i, ni)},${Math.min(j, nj)},${i === ni ? 'v' : 'h'}`;

/**
 * The state of one search. A state number is `(column * rows + row) * 4 + direction`. Costs hold
 * the estimate to the goal as well, so the heap pops the most promising state first.
 */
interface Walk {
  readonly s: Search;
  readonly ny: number;
  readonly cost: Float64Array;
  readonly prev: Int32Array;
  /** Length of the straight run that ends in a state, so a head gets a stem. */
  readonly run: Float64Array;
  readonly heap: Heap;
  readonly goals: Map<number, number>;
  readonly starts: Set<number>;
  readonly guess: (x: number, y: number) => number;
}

function begin(s: Search, a: Rect, b: Rect): Walk {
  const { xs, ys } = s.grid;
  const ny = ys.length;
  const xi = new Map(xs.map((v, i) => [v, i]));
  const yi = new Map(ys.map((v, i) => [v, i]));
  const at = (p: Point): number => ((xi.get(p.x) ?? -1) * ny + (yi.get(p.y) ?? -1)) * 4;
  const size = xs.length * ny * 4;
  const ends = portsOf(b);
  const guess = (x: number, y: number): number =>
    Math.min(...ends.map((g) => Math.abs(g.x - x) + Math.abs(g.y - y)));
  const w: Walk = {
    s,
    ny,
    cost: new Float64Array(size).fill(Infinity),
    prev: new Int32Array(size).fill(-1),
    run: new Float64Array(size),
    heap: new Heap(),
    goals: new Map(),
    starts: new Set(),
    guess,
  };
  const wantB = facing(b, a);
  for (const p of ends) w.goals.set(at(p) + ((p.d + 2) % 4), wantB.has(p.d) ? 0 : COST.side);
  const wantA = facing(a, b);
  for (const p of portsOf(a)) {
    const st = at(p) + p.d;
    if (st < 0) continue;
    w.cost[st] = (wantA.has(p.d) ? 0 : COST.side) + guess(p.x, p.y);
    w.starts.add(st);
    w.heap.push(st, w.cost[st] ?? 0);
  }
  return w;
}

const at = (values: ArrayLike<number>, i: number, fallback = 0): number => values[i] ?? fallback;

interface Move {
  readonly next: number;
  readonly x: number;
  readonly y: number;
  readonly key: string;
  readonly len: number;
  readonly turn: boolean;
}

/** The grid step from state `st` in direction `way`, or undefined when it reverses or is blocked. */
function moveOf(w: Walk, st: number, way: number): Move | undefined {
  const { xs, ys } = w.s.grid;
  const d = st % 4;
  if (way === (d + 2) % 4 || (w.starts.has(st) && way !== d)) return undefined;
  const cell = (st - d) / 4;
  const i = Math.floor(cell / w.ny);
  const j = cell % w.ny;
  const ni = i + at(DX, way);
  const nj = j + at(DY, way);
  if (ni < 0 || nj < 0 || ni >= xs.length || nj >= ys.length) return undefined;
  const [x0, y0, x, y] = [at(xs, i), at(ys, j), at(xs, ni), at(ys, nj)];
  if (!w.s.free(x, y) || !w.s.free((x0 + x) / 2, (y0 + y) / 2)) return undefined;
  return {
    next: (ni * w.ny + nj) * 4 + way,
    x,
    y,
    key: segKey(i, j, ni, nj),
    len: Math.abs(x - x0) + Math.abs(y - y0),
    turn: way !== d,
  };
}

/** Tries the move from state `st` one grid step in direction `way`. */
function relax(w: Walk, st: number, way: number): void {
  const m = moveOf(w, st, way);
  if (m === undefined) return;
  const { xs, ys } = w.s.grid;
  const cell = (st - (st % 4)) / 4;
  const here = w.guess(at(xs, Math.floor(cell / w.ny)), at(ys, cell % w.ny));
  const straight = (m.turn ? 0 : at(w.run, st)) + m.len;
  // A bend right in front of a head leaves the arrow without a stem.
  const goal = w.goals.get(m.next);
  const stub = goal !== undefined && straight < COST.stem ? COST.bend : 0;
  const g =
    at(w.cost, st) -
    here +
    m.len * w.s.shared(m.key) +
    (m.turn ? COST.bend : 0) +
    stub +
    (goal ?? 0);
  const was = at(w.cost, m.next, Infinity) - w.guess(m.x, m.y);
  // On a tie the longer straight run wins, so the bend moves away from the head.
  if (g > was || (g === was && straight <= at(w.run, m.next))) return;
  w.cost[m.next] = g + w.guess(m.x, m.y);
  w.prev[m.next] = st;
  w.run[m.next] = straight;
  w.heap.push(m.next, g + w.guess(m.x, m.y));
}

/** The grid cells from the start to `found`, as points and run keys. */
function trace(w: Walk, found: number): { points: Point[]; keys: string[] } {
  const { xs, ys } = w.s.grid;
  const cells: number[] = [];
  for (let st = found; st >= 0; st = w.prev[st] ?? -1) cells.push((st - (st % 4)) / 4);
  cells.reverse();
  const points = cells.map((c) => ({ x: xs[Math.floor(c / w.ny)] ?? 0, y: ys[c % w.ny] ?? 0 }));
  const keys = cells.slice(1).map((c, k) => {
    const p = cells[k] ?? 0;
    return segKey(Math.floor(p / w.ny), p % w.ny, Math.floor(c / w.ny), c % w.ny);
  });
  return { points, keys };
}

/** Cheapest orthogonal path from a port of `a` to a port of `b` over the grid. */
export function search(
  s: Search,
  a: Rect,
  b: Rect,
): { points: Point[]; keys: string[] } | undefined {
  const w = begin(s, a, b);
  while (w.heap.size > 0) {
    const st = w.heap.pop() ?? -1;
    if (w.goals.has(st)) return trace(w, st);
    for (let way = 0; way < 4; way += 1) relax(w, st, way);
  }
  return undefined;
}
