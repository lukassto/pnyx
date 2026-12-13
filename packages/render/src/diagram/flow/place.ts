// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { FlowDirection, FlowGraph, FlowShape } from '@pnyx/core';
import { FLOW_TEXT, textWidth, wrapLabel } from './measure';
import { orderLayers, rankItems } from './rank';
import type { Pair } from './rank';
import { crossCentres } from './align';
import type { Link } from './align';

/** A box in px of the drawing. */
export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface PlacedNode extends Rect {
  readonly id: string;
  readonly lines: readonly string[];
  readonly shape: FlowShape;
}

export interface PlacedGroup extends Rect {
  readonly id: string;
  readonly label: string;
  /** Nesting depth, 0 for a group at the top. Deeper groups get a stronger fill. */
  readonly depth: number;
  /** The nodes inside, at any depth. */
  readonly members: ReadonlySet<string>;
  /** The strip that holds the label: edges never run through it. */
  readonly band: Rect;
}

/** Where every node and group sits. */
export interface FlowPlan {
  readonly width: number;
  readonly height: number;
  readonly nodes: ReadonlyMap<string, PlacedNode>;
  readonly groups: ReadonlyMap<string, PlacedGroup>;
  /** Layers of the top level, for the balance step. */
  readonly layers: number;
}

/** Spacing of the layout. Edges run in the gaps, so the gaps leave room for a bend and a head. */
export const SPACE = {
  pad: 26,
  band: 46,
  rank: 96,
  nodeX: 32,
  nodeY: 18,
  nodeMin: 150,
  wrap: 360,
} as const;

interface Size {
  w: number;
  h: number;
}

interface Work {
  readonly graph: FlowGraph;
  readonly parent: ReadonlyMap<string, string>;
  readonly kids: ReadonlyMap<string, string[]>;
  readonly size: Map<string, Size>;
  readonly local: Map<string, { x: number; y: number }>;
  readonly content: Map<string, { x: number; y: number }>;
  readonly lines: Map<string, string[]>;
}

const ROOT = '';
/** How much taller the exact line-up of linked nodes may make a level than the plain one. */
const STAIR = 1.1;

/** The item of group `g` that holds `id`, or undefined when `id` is not inside `g`. */
function itemOf(work: Work, g: string, id: string): string | undefined {
  let at = id;
  for (let guard = 0; guard < 64; guard += 1) {
    const up = work.parent.get(at);
    if (up === undefined) return undefined;
    if (up === g) return at;
    at = up;
  }
  return undefined;
}

function nodeSize(work: Work, id: string): Size {
  const node = work.graph.nodes.find((n) => n.id === id);
  const lines = wrapLabel(node?.label ?? id, FLOW_TEXT.node, SPACE.wrap);
  work.lines.set(id, lines);
  const textW = Math.max(...lines.map((l) => textWidth(l, FLOW_TEXT.node)));
  const textH = lines.length * FLOW_TEXT.node * FLOW_TEXT.line;
  const round = node?.shape === 'circle' || node?.shape === 'diamond' || node?.shape === 'hexagon';
  const w = Math.max(SPACE.nodeMin, textW + 2 * SPACE.nodeX) * (round ? 1.25 : 1);
  const h = (textH + 2 * SPACE.nodeY) * (node?.shape === 'cylinder' ? 1.45 : round ? 1.35 : 1);
  return { w: Math.round(w), h: Math.round(h) };
}

/** Where node `id` sits inside `item` on the cross axis, from the centre of `item`. */
function offsetIn(work: Work, item: string, id: string, across: boolean): number {
  if (item === id) return 0;
  const axis = (v: { x: number; y: number } | Size | undefined): number =>
    v === undefined ? 0 : 'w' in v ? (across ? v.h : v.w) : across ? v.y : v.x;
  let at = axis(work.local.get(id)) + axis(work.size.get(id)) / 2;
  let up = work.parent.get(id);
  for (let guard = 0; up !== undefined && up !== item && guard < 64; guard += 1) {
    at += axis(work.content.get(up)) + axis(work.local.get(up));
    up = work.parent.get(up);
  }
  return at + axis(work.content.get(item)) - axis(work.size.get(item)) / 2;
}

function groupSize(work: Work, id: string, dir: FlowDirection): Size {
  const group = work.graph.groups.find((g) => g.id === id);
  const inner = layoutGroup(work, id, group?.direction ?? dir, SPACE.rank).size;
  const label = textWidth((group?.label ?? id).toUpperCase(), FLOW_TEXT.group, true) * 1.15;
  const w = Math.max(inner.w, label, SPACE.nodeMin) + 2 * SPACE.pad;
  work.content.set(id, { x: (w - inner.w) / 2, y: SPACE.pad + SPACE.band });
  return { w: Math.round(w), h: Math.round(inner.h + 2 * SPACE.pad + SPACE.band) };
}

/** Lays out the items of one group in its own direction. Positions are local to the group. */
function layoutGroup(
  work: Work,
  g: string,
  dir: FlowDirection,
  gap: number,
): { size: Size; layers: number } {
  const items = work.kids.get(g) ?? [];
  for (const item of items)
    work.size.set(item, work.kids.has(item) ? groupSize(work, item, dir) : nodeSize(work, item));
  const across = dir === 'LR' || dir === 'RL';
  const seen = new Set<string>();
  const pairs: Pair[] = [];
  const links: Link[] = [];
  for (const e of work.graph.edges) {
    const a = itemOf(work, g, e.from);
    const b = itemOf(work, g, e.to);
    if (a === undefined || b === undefined || a === b) continue;
    links.push({
      a,
      b,
      oa: offsetIn(work, a, e.from, across),
      ob: offsetIn(work, b, e.to, across),
    });
    if (seen.has(`${a}\n${b}`)) continue;
    seen.add(`${a}\n${b}`);
    pairs.push([a, b]);
  }
  const layers = orderLayers(items, rankItems(items, pairs), pairs);
  const main = (i: string): number => (across ? work.size.get(i)?.w : work.size.get(i)?.h) ?? 0;
  const cross = (i: string): number => (across ? work.size.get(i)?.h : work.size.get(i)?.w) ?? 0;
  const extent = (c: ReadonlyMap<string, number>): [number, number] => [
    Math.min(...items.map((i) => (c.get(i) ?? 0) - cross(i) / 2)),
    Math.max(...items.map((i) => (c.get(i) ?? 0) + cross(i) / 2)),
  ];
  // Lining up with the exact nodes can stack groups into a staircase: keep it only when cheap.
  const isGroup = (i: string): boolean => work.kids.has(i);
  const exact = crossCentres(layers, links, cross, isGroup);
  const plain = crossCentres(
    layers,
    links.map((l) => ({ ...l, oa: 0, ob: 0 })),
    cross,
    isGroup,
  );
  const span = (c: ReadonlyMap<string, number>): number => extent(c)[1] - extent(c)[0];
  const centre = span(exact) <= span(plain) * STAIR ? exact : plain;
  const [low, high] = extent(centre);
  const depth = layers.map((layer) => Math.max(0, ...layer.map(main)));
  const length = depth.reduce((s, d) => s + d, 0) + gap * Math.max(0, layers.length - 1);
  let start = 0;
  layers.forEach((layer, r) => {
    for (const item of layer) {
      const m0 = start + ((depth[r] ?? 0) - main(item)) / 2;
      const m = dir === 'RL' || dir === 'BT' ? length - m0 - main(item) : m0;
      const c = (centre.get(item) ?? 0) - cross(item) / 2 - low;
      work.local.set(item, across ? { x: m, y: c } : { x: c, y: m });
    }
    start += (depth[r] ?? 0) + gap;
  });
  const size = across ? { w: length, h: high - low } : { w: high - low, h: length };
  return { size: items.length === 0 ? { w: 0, h: 0 } : size, layers: layers.length };
}

function prepare(graph: FlowGraph): Work {
  const parent = new Map<string, string>();
  const kids = new Map<string, string[]>([[ROOT, []]]);
  for (const g of graph.groups) kids.set(g.id, []);
  for (const g of graph.groups) parent.set(g.id, g.parent ?? ROOT);
  for (const n of graph.nodes) parent.set(n.id, n.group ?? ROOT);
  for (const id of [...graph.groups.map((g) => g.id), ...graph.nodes.map((n) => n.id)])
    kids.get(parent.get(id) ?? ROOT)?.push(id);
  return {
    graph,
    parent,
    kids,
    size: new Map(),
    local: new Map(),
    content: new Map(),
    lines: new Map(),
  };
}

/** Places every node and group of a flowchart. `gap` widens the top level for balance. */
export function placeFlow(graph: FlowGraph, gap: number = SPACE.rank): FlowPlan {
  const work = prepare(graph);
  const top = layoutGroup(work, ROOT, graph.direction, gap);
  const nodes = new Map<string, PlacedNode>();
  const groups = new Map<string, PlacedGroup>();
  const members = (g: string): Set<string> =>
    new Set((work.kids.get(g) ?? []).flatMap((k) => (work.kids.has(k) ? [...members(k)] : [k])));
  const visit = (g: string, ox: number, oy: number, depth: number): void => {
    for (const item of work.kids.get(g) ?? []) {
      const at = work.local.get(item) ?? { x: 0, y: 0 };
      const size = work.size.get(item) ?? { w: 0, h: 0 };
      const rect = { x: ox + at.x, y: oy + at.y, ...size };
      const node = graph.nodes.find((n) => n.id === item);
      if (node !== undefined) {
        nodes.set(item, {
          ...rect,
          id: item,
          lines: work.lines.get(item) ?? [],
          shape: node.shape,
        });
        continue;
      }
      const band = { x: rect.x, y: rect.y, w: rect.w, h: SPACE.pad + SPACE.band - 10 };
      const label = graph.groups.find((x) => x.id === item)?.label ?? item;
      groups.set(item, { ...rect, id: item, label, depth, members: members(item), band });
      const inner = work.content.get(item) ?? { x: 0, y: 0 };
      visit(item, rect.x + inner.x, rect.y + inner.y, depth + 1);
    }
  };
  visit(ROOT, 0, 0, 0);
  return { width: top.size.w, height: top.size.h, nodes, groups, layers: top.layers };
}
