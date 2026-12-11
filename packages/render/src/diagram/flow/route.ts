// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { FlowEdge } from '@pnyx/core';
import { buildGrid, CLEAR, inside } from './grid';
import type { FlowPlan, Rect } from './place';
import { COST, DX, DY, portsOf, search } from './search';
import type { Point, Port } from './search';

export type { Point } from './search';

interface Blocker {
  readonly rect: Rect;
  readonly grow: number;
}

/** What an edge must avoid: other nodes, groups that hold neither end, and every label strip. */
function blockers(plan: FlowPlan, edge: FlowEdge): Blocker[] {
  const ends = new Set([edge.from, edge.to]);
  const out: Blocker[] = [];
  for (const node of plan.nodes.values()) out.push({ rect: node, grow: CLEAR - 0.5 });
  for (const group of plan.groups.values()) {
    const holds = group.members.has(edge.from) || group.members.has(edge.to);
    if (ends.has(group.id)) out.push({ rect: group, grow: CLEAR - 0.5 });
    else if (!holds) out.push({ rect: group, grow: CLEAR - 0.5 });
    if (!ends.has(group.id)) out.push({ rect: group.band, grow: 2 });
  }
  return out;
}

/** True when the point lies on the outward run of a port, inside the clearance. */
const onRun = (ports: readonly Port[], x: number, y: number): boolean =>
  ports.some((p) => {
    const along = (x - p.x) * (DX[p.d] ?? 0) + (y - p.y) * (DY[p.d] ?? 0);
    const off = Math.abs((x - p.x) * (DY[p.d] ?? 0)) + Math.abs((y - p.y) * (DX[p.d] ?? 0));
    return off === 0 && along >= 0 && along <= CLEAR;
  });

/** Drops points in the middle of straight runs. */
function simplify(points: readonly Point[]): Point[] {
  return points.filter((p, k) => {
    const a = points[k - 1];
    const b = points[k + 1];
    if (a === undefined || b === undefined) return true;
    return !((a.x === p.x && p.x === b.x) || (a.y === p.y && p.y === b.y));
  });
}

const rectOf = (plan: FlowPlan, id: string): Rect | undefined =>
  plan.nodes.get(id) ?? plan.groups.get(id);

/**
 * Routes every edge orthogonally around the boxes. Edges that share an end may share a run, so
 * edges into one box meet in one head; edges with different ends avoid each other's runs.
 */
export function routeFlow(plan: FlowPlan, edges: readonly FlowEdge[]): (Point[] | undefined)[] {
  const all = [...plan.nodes.values(), ...plan.groups.values()];
  const grid = buildGrid(all, plan.width, plan.height);
  const used = new Map<string, FlowEdge[]>();
  const order = edges
    .map((edge, index) => ({ edge, index }))
    .sort((p, q) => span(plan, p.edge) - span(plan, q.edge));
  const out: (Point[] | undefined)[] = edges.map(() => undefined);
  for (const { edge, index } of order) {
    const a = rectOf(plan, edge.from);
    const b = rectOf(plan, edge.to);
    if (a === undefined || b === undefined || edge.from === edge.to) continue;
    const walls = blockers(plan, edge);
    const runs = [...portsOf(a), ...portsOf(b)];
    const found = search(
      {
        grid,
        free: (x, y) => onRun(runs, x, y) || !walls.some((w) => inside(w.rect, x, y, w.grow)),
        shared: (key) => factor(used.get(key) ?? [], edge),
      },
      a,
      b,
    );
    if (found === undefined) continue;
    for (const key of found.keys) used.set(key, [...(used.get(key) ?? []), edge]);
    out[index] = simplify(found.points);
  }
  return out;
}

/** The length factor of a run that `others` already use, for `edge`. */
function factor(others: readonly FlowEdge[], edge: FlowEdge): number {
  if (others.some((o) => o.from !== edge.from && o.to !== edge.to)) return COST.other;
  return others.length > 0 ? COST.bundle : 1;
}

function span(plan: FlowPlan, edge: FlowEdge): number {
  const a = rectOf(plan, edge.from);
  const b = rectOf(plan, edge.to);
  if (a === undefined || b === undefined) return 0;
  return Math.abs(a.x + a.w / 2 - b.x - b.w / 2) + Math.abs(a.y + a.h / 2 - b.y - b.h / 2);
}
