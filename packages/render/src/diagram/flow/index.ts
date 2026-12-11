// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { parseFlow } from '@pnyx/core';
import type { FlowGraph } from '@pnyx/core';
import { html, join, text } from '../../html/safe';
import { placeFlow, SPACE } from './place';
import type { FlowPlan } from './place';
import { routeFlow } from './route';
import { edgeHeads, edgeLabel, edgeLine, groupSvg, nodeSvg } from './svg';

/** Room around the drawing, so heads and strokes at the border are not cut. */
const MARGIN = 24;
/** The most a top-level gap grows to fill the slide. */
const MAX_STRETCH = 180;

/** A drawn flowchart and the size of its view box. */
export interface FlowDrawing {
  readonly svg: string;
  readonly width: number;
  readonly height: number;
}

/**
 * Widens the gaps of the top level when the picture is narrower than the slide area in its
 * reading direction, so a short chain does not sit small in the middle of a wide slide.
 */
function balanced(graph: FlowGraph, area: { w: number; h: number }): FlowPlan {
  const plan = placeFlow(graph);
  if (plan.layers < 2 || plan.width <= 0 || plan.height <= 0) return plan;
  const aspect = area.w / area.h;
  const across = graph.direction === 'LR' || graph.direction === 'RL';
  const missing = across ? plan.height * aspect - plan.width : plan.width / aspect - plan.height;
  if (missing <= 0) return plan;
  const extra = Math.min(MAX_STRETCH, (missing * 0.7) / (plan.layers - 1));
  return placeFlow(graph, SPACE.rank + extra);
}

/** Nodes with the most edges, when one stands out: the hub of the picture gets the accent. */
function hubs(graph: FlowGraph): Set<string> {
  const degree = new Map<string, number>();
  for (const e of graph.edges)
    for (const id of [e.from, e.to]) degree.set(id, (degree.get(id) ?? 0) + 1);
  const ranked = [...degree].filter(([id]) => graph.nodes.some((n) => n.id === id));
  const top = Math.max(0, ...ranked.map(([, d]) => d));
  const best = ranked.filter(([, d]) => d === top);
  return top >= 3 && best.length === 1 ? new Set(best.map(([id]) => id)) : new Set();
}

/**
 * Draws a Mermaid flowchart without a browser: pnyx lays it out in layers, groups subgraphs in
 * padded frames and routes edges orthogonally around boxes. Undefined when the source is outside
 * the subset, so the caller can fall back to Mermaid. Colours come from classes, so the picture
 * follows the deck theme and its other scheme.
 */
export function drawFlow(source: string, area: { w: number; h: number }): FlowDrawing | undefined {
  const parsed = parseFlow(source);
  if (!parsed.ok) return undefined;
  const { graph } = parsed;
  const plan = balanced(graph, area);
  const routes = routeFlow(plan, graph.edges);
  const accent = hubs(graph);
  const groups = [...plan.groups.values()].sort((a, b) => a.depth - b.depth).map(groupSvg);
  const heads = new Set<string>();
  const lines = graph.edges.map((edge, k) => {
    const route = routes[k];
    if (route === undefined) return html``;
    for (const d of edgeHeads(edge, route)) heads.add(d);
    return edgeLine(edge, route);
  });
  const labels = graph.edges.map((edge, k) => {
    const route = routes[k];
    return route === undefined ? html`` : edgeLabel(edge, route);
  });
  const nodes = [...plan.nodes.values()].map((node) => nodeSvg(node, accent.has(node.id)));
  const width = Math.ceil(plan.width + 2 * MARGIN);
  const height = Math.ceil(plan.height + 2 * MARGIN);
  const svg = html`<svg class="fl-root" viewBox="${-MARGIN} ${-MARGIN} ${width} ${height}">${join(groups)}<g class="fl-edges">${join(lines)}${join([...heads].map((d) => html`<path class="fl-head" d="${text(d)}"/>`))}</g>${join(nodes)}${join(labels)}</svg>`;
  return { svg, width, height };
}
