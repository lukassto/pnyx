// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { SceneFields } from '@pnyx/core';
import type { Box, Pt } from './place';

type Edge = NonNullable<SceneFields['edges']>[number];

/** One piece of a path: a straight line or a cubic curve, in canvas units. */
export type Seg =
  | { readonly k: 'L'; readonly a: Pt; readonly b: Pt }
  | { readonly k: 'C'; readonly a: Pt; readonly c1: Pt; readonly c2: Pt; readonly b: Pt };

/** A routed edge: its pieces, its length and where the label goes. */
export interface Route {
  readonly segs: readonly Seg[];
  readonly length: number;
  readonly mid: Pt;
}

/** Room between a node outline and the end of an edge, so the arrow head stays visible. */
const GAP = 10;
/** How high a loop rises above (or sinks below) the nodes it joins. */
const LIFT = { min: 60, max: 180, share: 0.22 } as const;
/** Pieces a cubic is cut into to measure it: enough for a smooth travel at stage size. */
const CUTS = 24;

const r1 = (n: number): number => Math.round(n * 10) / 10;
const dist = (a: Pt, b: Pt): number => Math.hypot(b.x - a.x, b.y - a.y);
const lerp = (a: Pt, b: Pt, t: number): Pt => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});

/** The point on the outline of a box in the direction of `toward`, plus the gap. */
export function edgePoint(box: Box, toward: Pt): Pt {
  const dx = toward.x - box.x;
  const dy = toward.y - box.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const hw = box.w / 2;
  const hh = box.h / 2;
  let t: number;
  if (box.shape === 'circle') t = Math.min(hw, hh);
  else if (box.shape === 'diamond') t = 1 / (Math.abs(ux) / hw + Math.abs(uy) / hh || 1);
  else
    t = Math.min(ux === 0 ? Infinity : hw / Math.abs(ux), uy === 0 ? Infinity : hh / Math.abs(uy));
  return { x: box.x + ux * (t + GAP), y: box.y + uy * (t + GAP) };
}

/** A point of a cubic at `t`. */
function cubicAt(s: Extract<Seg, { k: 'C' }>, t: number): Pt {
  const u = 1 - t;
  const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t] as const;
  return {
    x: w[0] * s.a.x + w[1] * s.c1.x + w[2] * s.c2.x + w[3] * s.b.x,
    y: w[0] * s.a.y + w[1] * s.c1.y + w[2] * s.c2.y + w[3] * s.b.y,
  };
}

/** Points along a piece, ends included: two for a line, a polyline for a curve. */
export function samples(s: Seg): Pt[] {
  if (s.k === 'L') return [s.a, s.b];
  return Array.from({ length: CUTS + 1 }, (_v, i) => cubicAt(s, i / CUTS));
}

/** The length of a piece: exact for a line, by fixed subdivision for a curve. */
export function segLength(s: Seg): number {
  const pts = samples(s);
  let total = 0;
  pts.slice(1).forEach((p, i) => {
    total += dist(pts[i] ?? p, p);
  });
  return total;
}

/** The pieces in the other direction, so a packet can run an edge backwards. */
export const reverse = (segs: readonly Seg[]): Seg[] =>
  [...segs]
    .reverse()
    .map((s) =>
      s.k === 'L' ? { k: 'L', a: s.b, b: s.a } : { k: 'C', a: s.b, c1: s.c2, c2: s.c1, b: s.a },
    );

/** SVG path data of pieces, rounded to tenths. Only numbers from pnyx reach it. */
export function pathData(segs: readonly Seg[], move = true): string {
  return segs
    .map((s, i) => {
      const head = move && i === 0 ? `M${r1(s.a.x)} ${r1(s.a.y)}` : `L${r1(s.a.x)} ${r1(s.a.y)}`;
      const body =
        s.k === 'L'
          ? `L${r1(s.b.x)} ${r1(s.b.y)}`
          : `C${r1(s.c1.x)} ${r1(s.c1.y)} ${r1(s.c2.x)} ${r1(s.c2.y)} ${r1(s.b.x)} ${r1(s.b.y)}`;
      return `${head}${body}`;
    })
    .join('');
}

/** The direction at the end of a piece, for the arrow head. */
function endTangent(s: Seg): Pt {
  const from = s.k === 'L' ? s.a : dist(s.c2, s.b) > 0.01 ? s.c2 : s.c1;
  return { x: s.b.x - from.x, y: s.b.y - from.y };
}

function lineRoute(a: Box, b: Box, via: readonly Pt[]): Seg[] {
  const pts = [edgePoint(a, via[0] ?? b), ...via, edgePoint(b, via.at(-1) ?? a)];
  return pts.slice(1).map((p, i) => ({ k: 'L', a: pts[i] ?? p, b: p }));
}

/**
 * One bend. A decision (a diamond) and a target that sits more above or below than beside leave
 * through the top or the bottom first, so the branches of a decision never share a line. Other
 * nodes leave through the side that faces the target. Nodes in line get a straight run.
 */
function orthogonalRoute(a: Box, b: Box): Seg[] {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const vertical = a.shape === 'diamond' || Math.abs(dy) > Math.abs(dx);
  if (vertical) {
    if (Math.abs(dx) <= b.w / 2 - 4 || Math.abs(dy) <= a.h / 2) return lineRoute(a, b, []);
    const start = { x: a.x, y: a.y + Math.sign(dy) * (a.h / 2 + GAP) };
    const corner = { x: a.x, y: b.y };
    const end = { x: b.x - Math.sign(dx) * (b.w / 2 + GAP), y: b.y };
    return [
      { k: 'L', a: start, b: corner },
      { k: 'L', a: corner, b: end },
    ];
  }
  if (Math.abs(dy) <= b.h / 2 - 4 || Math.abs(dx) <= a.w / 2) return lineRoute(a, b, []);
  const start = { x: a.x + (Math.sign(dx) || 1) * (a.w / 2 + GAP), y: a.y };
  const corner = { x: b.x, y: a.y };
  const end = { x: b.x, y: b.y - Math.sign(dy) * (b.h / 2 + GAP) };
  return [
    { k: 'L', a: start, b: corner },
    { k: 'L', a: corner, b: end },
  ];
}

function curveRoute(a: Box, b: Box): Seg[] {
  const p = edgePoint(a, b);
  const q = edgePoint(b, a);
  const len = dist(p, q);
  const nx = -(q.y - p.y) / (len || 1);
  const ny = (q.x - p.x) / (len || 1);
  const bow = len * 0.22;
  const c1 = { x: p.x + (q.x - p.x) / 3 + nx * bow, y: p.y + (q.y - p.y) / 3 + ny * bow };
  const c2 = {
    x: p.x + ((q.x - p.x) * 2) / 3 + nx * bow,
    y: p.y + ((q.y - p.y) * 2) / 3 + ny * bow,
  };
  return [{ k: 'C', a: p, c1, c2, b: q }];
}

/** A loop that leaves the top (or bottom) of one node and comes down (or up) into the other. */
function arcRoute(a: Box, b: Box, over: boolean, canvasH: number): Seg[] {
  const dir = over ? -1 : 1;
  const p = { x: a.x, y: a.y + dir * (a.h / 2 + GAP) };
  const q = { x: b.x, y: b.y + dir * (b.h / 2 + GAP) };
  const lift = Math.min(LIFT.max, Math.max(LIFT.min, Math.abs(b.x - a.x) * LIFT.share));
  const edge = over ? Math.min(p.y, q.y) - lift : Math.max(p.y, q.y) + lift;
  const peak = over ? Math.max(4, edge) : Math.min(canvasH - 4, edge);
  return [{ k: 'C', a: p, c1: { x: p.x, y: peak }, c2: { x: q.x, y: peak }, b: q }];
}

/** The point halfway along a route, by length. */
function midpoint(segs: readonly Seg[], length: number): Pt {
  let left = length / 2;
  for (const s of segs) {
    const l = segLength(s);
    if (left <= l)
      return s.k === 'L'
        ? lerp(s.a, s.b, l === 0 ? 0 : left / l)
        : cubicAt(s, l === 0 ? 0 : left / l);
    left -= l;
  }
  return segs.at(-1)?.b ?? { x: 0, y: 0 };
}

/** Routes one edge between two placed nodes. `via` points turn any route into a polyline. */
export function routeEdge(edge: Edge, a: Box, b: Box, canvasH: number): Route {
  const via = (edge.via ?? []).map(([x, y]) => ({ x, y }));
  const route = edge.route ?? 'line';
  const segs =
    via.length > 0 || route === 'line'
      ? lineRoute(a, b, via)
      : route === 'orthogonal'
        ? orthogonalRoute(a, b)
        : route === 'curve'
          ? curveRoute(a, b)
          : arcRoute(a, b, route === 'arc-over', canvasH);
  const length = segs.reduce((sum, s) => sum + segLength(s), 0);
  return { segs, length, mid: midpoint(segs, length) };
}

/** An arrow head at the end of a piece, as path data. */
export function arrowHead(s: Seg, size = 16): string {
  const t = endTangent(s);
  const len = Math.hypot(t.x, t.y) || 1;
  const ux = t.x / len;
  const uy = t.y / len;
  const bx = s.b.x - ux * size;
  const by = s.b.y - uy * size;
  const px = -uy * size * 0.6;
  const py = ux * size * 0.6;
  return `M${r1(bx + px)} ${r1(by + py)}L${r1(s.b.x)} ${r1(s.b.y)}L${r1(bx - px)} ${r1(by - py)}`;
}
