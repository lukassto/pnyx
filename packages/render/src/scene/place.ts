// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { SCENE_LIMITS } from '@pnyx/core';
import type { SceneFields } from '@pnyx/core';

type SceneNode = SceneFields['nodes'][number];
type Shape = NonNullable<SceneNode['shape']>;

/** A point in canvas units. */
export interface Pt {
  readonly x: number;
  readonly y: number;
}

/** A placed node: its centre, size and shape, in canvas units. */
export interface Box extends Pt {
  readonly w: number;
  readonly h: number;
  readonly shape: Shape;
}

/** A horizontal band of `layout: lanes`. */
interface Band {
  readonly y: number;
  readonly h: number;
}

/** The canvas and every node box, keyed by node id. */
export interface Placement {
  readonly w: number;
  readonly h: number;
  readonly boxes: ReadonlyMap<string, Box>;
  readonly bands: ReadonlyMap<string, Band>;
}

/** Sizes of a node without `size`, by shape. A circle stays round. */
const SIZE: Readonly<Partial<Record<string, readonly [number, number]>>> = {
  rect: [240, 104],
  pill: [240, 84],
  circle: [160, 160],
  diamond: [168, 120],
  label: [260, 64],
  image: [260, 170],
  slider: [720, 380],
};

const RECT = [240, 104] as const;

/** Room at the edges of the canvas for automatic placement. */
const MARGIN = 40;
/** The width of the lane labels at the left of `layout: lanes`. */
export const LANE_LABEL = 150;

const r1 = (n: number): number => Math.round(n * 10) / 10;

function sizeOf(node: SceneNode): readonly [number, number] {
  // The table is closed, so a shape it does not know (a page is data) takes the default box.
  return node.size ?? SIZE[node.shape ?? 'rect'] ?? RECT;
}

/** `count` centres spread evenly over `from..to`. */
const spread = (count: number, from: number, to: number): number[] =>
  Array.from({ length: count }, (_v, i) => from + ((i + 0.5) * (to - from)) / count);

/** Centres on an ellipse inside the canvas, the first at the top, clockwise. */
function ring(count: number, w: number, h: number, biggest: readonly [number, number]): Pt[] {
  const rx = Math.max(10, w / 2 - biggest[0] / 2 - MARGIN);
  const ry = Math.max(10, h / 2 - biggest[1] / 2 - MARGIN / 2);
  return Array.from({ length: count }, (_v, i) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / Math.max(1, count);
    return { x: r1(w / 2 + rx * Math.cos(a)), y: r1(h / 2 + ry * Math.sin(a)) };
  });
}

/** Cells of a grid with about the aspect of the canvas, row by row. */
function grid(count: number, w: number, h: number): Pt[] {
  const cols = Math.max(1, Math.ceil(Math.sqrt((count * w) / h)));
  const rows = Math.max(1, Math.ceil(count / cols));
  const xs = spread(cols, MARGIN, w - MARGIN);
  const ys = spread(rows, MARGIN, h - MARGIN);
  return Array.from({ length: count }, (_v, i) => ({
    x: r1(xs[i % cols] ?? w / 2),
    y: r1(ys[Math.floor(i / cols)] ?? h / 2),
  }));
}

/** The bands of `layout: lanes`: equal heights from top to bottom. */
function bandsOf(scene: SceneFields, h: number): Map<string, Band> {
  const lanes = scene.lanes ?? [];
  const each = h / Math.max(1, lanes.length);
  return new Map(lanes.map((lane, i) => [lane.id, { y: r1(i * each), h: r1(each) }]));
}

/** Nodes in lanes: each lane spreads its own nodes over the width right of the labels. */
function laneCentres(
  scene: SceneFields,
  free: readonly SceneNode[],
  w: number,
  bands: Map<string, Band>,
): Map<string, Pt> {
  const out = new Map<string, Pt>();
  const first = scene.lanes?.[0]?.id;
  for (const [id, band] of bands) {
    const members = free.filter((n) => (n.lane ?? first) === id);
    const xs = spread(members.length, LANE_LABEL + MARGIN, w - MARGIN);
    members.forEach((n, i) => out.set(n.id, { x: r1(xs[i] ?? w / 2), y: r1(band.y + band.h / 2) }));
  }
  return out;
}

function autoCentres(
  scene: SceneFields,
  free: readonly SceneNode[],
  w: number,
  h: number,
  bands: Map<string, Band>,
): Map<string, Pt> {
  const layout = scene.layout ?? 'free';
  if (layout === 'lanes') return laneCentres(scene, free, w, bands);
  const biggest = free.reduce<readonly [number, number]>(
    (m, n) => {
      const s = sizeOf(n);
      return [Math.max(m[0], s[0]), Math.max(m[1], s[1])];
    },
    [0, 0],
  );
  const points =
    layout === 'ring'
      ? ring(free.length, w, h, biggest)
      : layout === 'grid'
        ? grid(free.length, w, h)
        : spread(free.length, MARGIN, w - MARGIN).map((x) => ({ x: r1(x), y: r1(h / 2) }));
  return new Map(free.map((n, i) => [n.id, points[i] ?? { x: w / 2, y: h / 2 }]));
}

/**
 * Places every node. A node with `at` sits there, in every layout. The others are placed by the
 * layout: `row` (and `free`) in one row through the middle, `ring` on an ellipse, `grid` in rows,
 * `lanes` in their band. Pure and deterministic, so a build always gives the same picture.
 */
export function placeScene(scene: SceneFields): Placement {
  const w = scene.canvas?.w ?? SCENE_LIMITS.canvas.w;
  const h = scene.canvas?.h ?? SCENE_LIMITS.canvas.h;
  const bands = bandsOf(scene, h);
  const free = scene.nodes.filter((n) => n.at === undefined);
  const auto = autoCentres(scene, free, w, h, bands);
  const boxes = new Map<string, Box>();
  for (const n of scene.nodes) {
    const [bw, bh] = sizeOf(n);
    const c = n.at === undefined ? auto.get(n.id) : { x: n.at[0], y: n.at[1] };
    boxes.set(n.id, { x: c?.x ?? w / 2, y: c?.y ?? h / 2, w: bw, h: bh, shape: n.shape ?? 'rect' });
  }
  return { w, h, boxes, bands };
}
