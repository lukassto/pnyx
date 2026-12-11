// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { z } from 'zod';
import { SCENE_LIMITS as L } from '../config/scene-limits';
import { inline, localRef, slug } from './primitives';

/**
 * The `scene` slide type: a free canvas of nodes, edges, groups and lanes, packets that travel
 * along edges, and a timeline of steps. It is data only, so it works at the trust level `strict`:
 * the renderer computes every position, path and keyframe from these checked numbers and names.
 */

const id = slug.max(L.ids);
const coord = z.number().min(L.coord.min).max(L.coord.max);
const extent = z.number().min(L.size.min).max(L.size.max);
const point = z.tuple([coord, coord]);
const ms = z.number().int().min(L.effectMs.min).max(L.effectMs.max);
const ids = (max: number) => z.array(id).min(1).max(max);

/** Colour roles of the scene, resolved by the theme. */
const SCENE_TONES = ['accent', 'accent-alt', 'good', 'bad', 'muted', 'ink'] as const;
const tone = z.enum(SCENE_TONES);

/** Shapes of a node. `label` is text without a box, `slider` is the before and after widget. */
const NODE_SHAPES = ['rect', 'pill', 'circle', 'diamond', 'label', 'image', 'slider'] as const;

/** How a node or an edge comes on: `draw` traces the outline of an edge or a node. */
const SCENE_ENTERS = ['pop', 'fade', 'rise', 'draw', 'none'] as const;
/** What a node does while it is on show, by itself. */
const SCENE_IDLES = ['none', 'pulse', 'halo', 'breathe'] as const;
/** Text effects of a node label. */
const TEXT_EFFECTS = ['type', 'scramble', 'count'] as const;
/** How an edge finds its way: straight, with right angles, bowed, or as a loop over or under. */
const EDGE_ROUTES = ['line', 'orthogonal', 'curve', 'arc-over', 'arc-under'] as const;
/** Automatic placement of nodes that have no `at`. */
const SCENE_LAYOUTS = ['free', 'row', 'ring', 'grid', 'lanes'] as const;

const pane = z.strictObject({
  label: inline(L.text.label, L.words.label),
  image: localRef.optional(),
});

const effect = z.strictObject({
  kind: z.enum(TEXT_EFFECTS),
  /** Duration of the effect in milliseconds. */
  ms: ms.optional(),
});

const node = z.strictObject({
  id,
  shape: z.enum(NODE_SHAPES).optional(),
  label: inline(L.text.label, L.words.label).optional(),
  sub: inline(L.text.sub, L.words.sub).optional(),
  /** A short badge such as "1" or "A". */
  number: inline(4, 1).optional(),
  image: localRef.optional(),
  alt: inline(160).optional(),
  /** The centre of the node in canvas units. Without it the layout places the node. */
  at: point.optional(),
  size: z.tuple([extent, extent]).optional(),
  lane: id.optional(),
  tone: tone.optional(),
  style: z.enum(['solid', 'outline', 'dashed', 'ghost']).optional(),
  enter: z.enum(SCENE_ENTERS).optional(),
  idle: z.enum(SCENE_IDLES).optional(),
  effect: effect.optional(),
  /** With `transition: morph`, a node with the same id on the next slide flies to its place. */
  morph: id.optional(),
  /** The two panes of a `slider` node and where the divider starts, in percent. */
  before: pane.optional(),
  after: pane.optional(),
  value: z.number().min(0).max(100).optional(),
});

const edge = z.strictObject({
  id: id.optional(),
  from: id,
  to: id,
  route: z.enum(EDGE_ROUTES).optional(),
  via: z.array(point).max(L.via).optional(),
  arrow: z.enum(['end', 'start', 'both', 'none']).optional(),
  tone: tone.optional(),
  label: inline(L.text.label, L.words.edgeLabel).optional(),
  dashed: z.boolean().optional(),
  /** A dash that keeps moving along the edge. */
  flow: z.boolean().optional(),
  /** The line draws itself when it comes on. */
  draw: z.boolean().optional(),
});

const group = z.strictObject({
  id,
  label: inline(L.text.label, L.words.label).optional(),
  nodes: ids(L.nodes),
  tone: tone.optional(),
});

const lane = z.strictObject({
  id,
  label: inline(L.text.label, L.words.label),
  tone: tone.optional(),
});

const packet = z.strictObject({
  id,
  /** Node ids in order. Each pair of neighbours needs an edge between them. */
  path: z.array(id).min(2).max(L.pathNodes),
  /** A second path for `mode: alternate`, played on every other lap. */
  alt: z.array(id).min(2).max(L.pathNodes).optional(),
  mode: z.enum(['loop', 'once', 'alternate']).optional(),
  speed: z.number().min(L.speed.min).max(L.speed.max).optional(),
  dwell: z.number().int().min(0).max(L.dwell.max).optional(),
  count: z.number().int().min(1).max(L.count.max).optional(),
  trail: z.number().int().min(0).max(L.trail.max).optional(),
  tone: tone.optional(),
  /** Whether the nodes light up while the packet passes. Default true. */
  lights: z.boolean().optional(),
});

const step = z.strictObject({
  show: ids(L.nodes + L.edges).optional(),
  hide: ids(L.nodes + L.edges).optional(),
  highlight: ids(L.nodes + L.edges).optional(),
  play: ids(L.packets).optional(),
  caption: inline(L.text.caption, L.words.caption).optional(),
  slider: z.number().min(0).max(100).optional(),
});

/** Field shapes of the `scene` slide. */
export const sceneShape = {
  title: inline(80, 10).optional(),
  caption: inline(L.text.caption, L.words.caption).optional(),
  canvas: z
    .strictObject({
      w: z.number().int().min(L.canvas.minW).max(L.canvas.maxW),
      h: z.number().int().min(L.canvas.minH).max(L.canvas.maxH),
    })
    .optional(),
  layout: z.enum(SCENE_LAYOUTS).optional(),
  lanes: z.array(lane).min(1).max(L.lanes).optional(),
  nodes: z.array(node).min(1).max(L.nodes),
  edges: z.array(edge).max(L.edges).optional(),
  groups: z.array(group).max(L.groups).optional(),
  packets: z.array(packet).max(L.packets).optional(),
  steps: z.array(step).max(L.steps).optional(),
  drive: z.enum(['click', 'auto']).optional(),
  interval: z.number().int().min(L.interval.min).max(L.interval.max).optional(),
  repeat: z.enum(['once', 'loop']).optional(),
  /** One line for reduced motion and the handout, in place of the step captions. */
  summary: inline(L.text.summary, L.words.summary).optional(),
  /** The state that print, PDF and PNG show: the last step (default) or a step number. */
  export: z.union([z.literal('final'), z.number().int().min(0).max(L.steps)]).optional(),
};

/** One scene as the renderer receives it. */
export type SceneFields = z.output<z.ZodObject<typeof sceneShape>>;
