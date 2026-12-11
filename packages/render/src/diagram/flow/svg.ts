// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { FlowEdge } from '@pnyx/core';
import { html, join, NONE, text } from '../../html/safe';
import type { Html } from '../../html/safe';
import { FLOW_TEXT, textWidth } from './measure';
import type { PlacedGroup, PlacedNode } from './place';
import { SPACE } from './place';
import type { Point } from './route';

/** Length and half width of an arrow head, and the corner radius of a bend. */
const HEAD = { length: 16, half: 8 } as const;
const BEND = 12;

const n = (v: number): number => Math.round(v * 10) / 10;

function outline(node: PlacedNode, hub: boolean): Html {
  const { x, y, w, h } = node;
  const cls = `fl-node${hub ? ' fl-hub' : ''}`;
  const poly = (pts: readonly (readonly [number, number])[]): Html =>
    html`<polygon class="${text(cls)}" points="${text(pts.map(([a, b]) => `${n(a)},${n(b)}`).join(' '))}"/>`;
  switch (node.shape) {
    case 'circle':
      return html`<ellipse class="${text(cls)}" cx="${n(x + w / 2)}" cy="${n(y + h / 2)}" rx="${n(w / 2)}" ry="${n(h / 2)}"/>`;
    case 'diamond':
      return poly([
        [x + w / 2, y],
        [x + w, y + h / 2],
        [x + w / 2, y + h],
        [x, y + h / 2],
      ]);
    case 'hexagon': {
      const k = Math.min(28, w / 5);
      return poly([
        [x + k, y],
        [x + w - k, y],
        [x + w, y + h / 2],
        [x + w - k, y + h],
        [x + k, y + h],
        [x, y + h / 2],
      ]);
    }
    case 'cylinder': {
      const r = Math.min(14, h / 6);
      const arc = `A${n(w / 2)} ${n(r)} 0 0 0`;
      return html`<path class="${text(cls)}" d="${text(`M${n(x)} ${n(y + r)} ${arc} ${n(x + w)} ${n(y + r)} V${n(y + h - r)} ${arc} ${n(x)} ${n(y + h - r)} Z`)}"/><path class="fl-rim" d="${text(`M${n(x)} ${n(y + r)} ${arc.replace('0 0 0', '0 0 1')} ${n(x + w)} ${n(y + r)}`)}"/>`;
    }
    default: {
      const rx = node.shape === 'stadium' ? h / 2 : node.shape === 'round' ? 22 : 12;
      const inner =
        node.shape === 'subroutine'
          ? html`<path class="fl-rim" d="${text(`M${n(x + 14)} ${n(y)} V${n(y + h)} M${n(x + w - 14)} ${n(y)} V${n(y + h)}`)}"/>`
          : NONE;
      return html`<rect class="${text(cls)}" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(rx)}"/>${inner}`;
    }
  }
}

/** One node: its outline and its centred label lines. */
export function nodeSvg(node: PlacedNode, hub: boolean): Html {
  const lh = FLOW_TEXT.node * FLOW_TEXT.line;
  const shift = node.shape === 'cylinder' ? 8 : 0;
  const top = node.y + node.h / 2 + shift - ((node.lines.length - 1) * lh) / 2;
  const lines = node.lines.map(
    (line, k) =>
      html`<text class="fl-text" x="${n(node.x + node.w / 2)}" y="${n(top + k * lh)}" text-anchor="middle" dominant-baseline="central" font-size="${FLOW_TEXT.node}">${text(line)}</text>`,
  );
  return html`<g>${outline(node, hub)}${join(lines)}</g>`;
}

/** A group frame with its label in the top strip. */
export function groupSvg(group: PlacedGroup): Html {
  return html`<rect class="fl-group fl-d${group.depth % 2}" x="${n(group.x)}" y="${n(group.y)}" width="${n(group.w)}" height="${n(group.h)}" rx="18"/><text class="fl-glabel" x="${n(group.x + SPACE.pad)}" y="${n(group.y + SPACE.pad + FLOW_TEXT.group / 2)}" dominant-baseline="central" font-size="${FLOW_TEXT.group}">${text(group.label.toUpperCase())}</text>`;
}

/** Moves the end of a polyline back by `by` px along its last run. */
function trim(points: Point[], by: number, atEnd: boolean): void {
  const i = atEnd ? points.length - 1 : 0;
  const j = atEnd ? i - 1 : 1;
  const p = points[i];
  const q = points[j];
  if (p === undefined || q === undefined) return;
  const len = Math.abs(p.x - q.x) + Math.abs(p.y - q.y);
  const k = Math.min(by, len - 1) / Math.max(1, len);
  points[i] = { x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k };
}

/** An orthogonal polyline with rounded bends. */
function pathOf(points: readonly Point[]): string {
  let d = `M${n(points[0]?.x ?? 0)} ${n(points[0]?.y ?? 0)}`;
  for (let k = 1; k < points.length; k += 1) {
    const p = points[k] ?? { x: 0, y: 0 };
    const a = points[k - 1] ?? p;
    const b = points[k + 1];
    if (b === undefined) {
      d += ` L${n(p.x)} ${n(p.y)}`;
      continue;
    }
    const r = Math.min(
      BEND,
      (Math.abs(p.x - a.x) + Math.abs(p.y - a.y)) / 2,
      (Math.abs(b.x - p.x) + Math.abs(b.y - p.y)) / 2,
    );
    const before = { x: p.x - Math.sign(p.x - a.x) * r, y: p.y - Math.sign(p.y - a.y) * r };
    const after = { x: p.x + Math.sign(b.x - p.x) * r, y: p.y + Math.sign(b.y - p.y) * r };
    d += ` L${n(before.x)} ${n(before.y)} Q${n(p.x)} ${n(p.y)} ${n(after.x)} ${n(after.y)}`;
  }
  return d;
}

/** A triangle with its tip on `tip`, pointing away from `from`. */
function head(tip: Point, from: Point): string {
  const dx = Math.sign(tip.x - from.x);
  const dy = Math.sign(tip.y - from.y);
  const bx = tip.x - dx * HEAD.length;
  const by = tip.y - dy * HEAD.length;
  return `M${n(tip.x)} ${n(tip.y)} L${n(bx - dy * HEAD.half)} ${n(by - dx * HEAD.half)} L${n(bx + dy * HEAD.half)} ${n(by + dx * HEAD.half)} Z`;
}

/** The line of an edge, without its heads and label. */
export function edgeLine(edge: FlowEdge, route: readonly Point[]): Html {
  const pts = [...route];
  if (edge.head.end) trim(pts, HEAD.length - 2, true);
  if (edge.head.start) trim(pts, HEAD.length - 2, false);
  const style = edge.line === 'solid' ? '' : ` fl-${edge.line}`;
  return html`<path class="fl-edge${text(style)}" d="${text(pathOf(pts))}"/>`;
}

/** Arrow heads of an edge, keyed by their path so two edges into one port draw one head. */
export function edgeHeads(edge: FlowEdge, route: readonly Point[]): string[] {
  const out: string[] = [];
  const last = route.at(-1);
  const before = route.at(-2);
  if (edge.head.end && last !== undefined && before !== undefined) out.push(head(last, before));
  const first = route[0];
  const second = route[1];
  if (edge.head.start && first !== undefined && second !== undefined) out.push(head(first, second));
  return out;
}

/** The label of an edge on the middle of its longest run, on a backing plate. */
export function edgeLabel(edge: FlowEdge, route: readonly Point[]): Html {
  if (edge.label === undefined) return NONE;
  let best = { len: -1, x: 0, y: 0 };
  for (let k = 1; k < route.length; k += 1) {
    const a = route[k - 1] ?? { x: 0, y: 0 };
    const b = route[k] ?? a;
    const len = Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
    if (len > best.len) best = { len, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }
  const w = textWidth(edge.label, FLOW_TEXT.edge) + 20;
  const h = FLOW_TEXT.edge * 1.5;
  return html`<rect class="fl-plate" x="${n(best.x - w / 2)}" y="${n(best.y - h / 2)}" width="${n(w)}" height="${n(h)}" rx="8"/><text class="fl-elabel" x="${n(best.x)}" y="${n(best.y)}" text-anchor="middle" dominant-baseline="central" font-size="${FLOW_TEXT.edge}">${text(edge.label)}</text>`;
}
