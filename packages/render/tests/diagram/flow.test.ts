import { describe, expect, it } from 'vitest';
import { parseFlow, sanitizeSvg } from '@pnyx/core';
import type { FlowGraph } from '@pnyx/core';
import { drawFlow } from '../../src/diagram/flow/index';
import { placeFlow } from '../../src/diagram/flow/place';
import type { Rect } from '../../src/diagram/flow/place';
import { routeFlow } from '../../src/diagram/flow/route';
import type { Point } from '../../src/diagram/flow/route';

const AREA = { w: 1728, h: 612 };

const CLUSTER = `flowchart LR
  dev[kubectl apply] --> api
  subgraph cp[Control plane]
    direction TB
    api[API server] --> etcd[(etcd)]
    sched[Scheduler] --> api
    ctrl[Controllers] --> api
  end
  subgraph n1[Node 1]
    direction TB
    k1[kubelet] --> p1[Pod web]
    k1 --> p2[Pod web]
  end
  subgraph n2[Node 2]
    k2[kubelet] --> p3[Pod web]
    k2 --> p4[Pod worker]
  end
  api --> k1
  api --> k2`;

const graphOf = (source: string): FlowGraph => {
  const parsed = parseFlow(source);
  if (!parsed.ok) throw new Error(parsed.reason);
  return parsed.graph;
};

const strictlyInside = (r: Rect, p: Point): boolean =>
  p.x > r.x + 0.5 && p.x < r.x + r.w - 0.5 && p.y > r.y + 0.5 && p.y < r.y + r.h - 0.5;

/** Points every 4 px along an orthogonal route. */
function sample(route: readonly Point[]): Point[] {
  const out: Point[] = [];
  for (let k = 1; k < route.length; k += 1) {
    const a = route[k - 1] ?? { x: 0, y: 0 };
    const b = route[k] ?? a;
    const steps = Math.max(1, Math.ceil((Math.abs(a.x - b.x) + Math.abs(a.y - b.y)) / 4));
    for (let s = 0; s <= steps; s += 1)
      out.push({ x: a.x + ((b.x - a.x) * s) / steps, y: a.y + ((b.y - a.y) * s) / steps });
  }
  return out;
}

describe('placeFlow', () => {
  it('keeps every member inside its group, below the label strip', () => {
    const plan = placeFlow(graphOf(CLUSTER));
    for (const group of plan.groups.values())
      for (const id of group.members) {
        const node = plan.nodes.get(id);
        if (node === undefined) throw new Error(id);
        expect(node.x).toBeGreaterThan(group.x);
        expect(node.x + node.w).toBeLessThan(group.x + group.w);
        expect(node.y).toBeGreaterThanOrEqual(group.band.y + group.band.h);
        expect(node.y + node.h).toBeLessThan(group.y + group.h);
      }
  });

  it('honours the direction of a group', () => {
    const plan = placeFlow(graphOf(CLUSTER));
    const y = (id: string): number => plan.nodes.get(id)?.y ?? 0;
    const x = (id: string): number => plan.nodes.get(id)?.x ?? 0;
    // Top to bottom inside the control plane and node 1, left to right in node 2.
    expect(y('etcd')).toBeGreaterThan(y('api'));
    expect(y('p1')).toBeGreaterThan(y('k1'));
    expect(x('p3')).toBeGreaterThan(x('k2'));
    // The top level reads left to right: the entry, then the control plane, then the nodes.
    expect(x('dev')).toBeLessThan(plan.groups.get('cp')?.x ?? 0);
    expect(plan.groups.get('n1')?.x).toBeGreaterThan(plan.groups.get('cp')?.x ?? 0);
  });

  it('never lets two boxes of one level overlap', () => {
    const plan = placeFlow(graphOf(CLUSTER));
    const nodes = [...plan.nodes.values()];
    for (const a of nodes)
      for (const b of nodes) {
        if (a === b) continue;
        const apart = a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
        expect(apart, `${a.id} ${b.id}`).toBe(true);
      }
  });
});

describe('routeFlow', () => {
  it('routes every edge orthogonally without crossing a box', () => {
    const graph = graphOf(CLUSTER);
    const plan = placeFlow(graph);
    const routes = routeFlow(plan, graph.edges);
    graph.edges.forEach((edge, k) => {
      const route = routes[k];
      expect(route, `${edge.from} ${edge.to}`).toBeDefined();
      if (route === undefined) return;
      for (let i = 1; i < route.length; i += 1) {
        const a = route[i - 1];
        const b = route[i];
        expect(a?.x === b?.x || a?.y === b?.y).toBe(true);
      }
      for (const node of plan.nodes.values())
        for (const p of sample(route)) expect(strictlyInside(node, p), node.id).toBe(false);
      for (const band of [...plan.groups.values()].map((g) => g.band))
        for (const p of sample(route)) expect(strictlyInside(band, p)).toBe(false);
    });
  });

  it('ends edges into one box in one head', () => {
    const graph = graphOf(CLUSTER);
    const routes = routeFlow(placeFlow(graph), graph.edges);
    const ends = graph.edges
      .map((e, k) => ({ e, end: routes[k]?.at(-1) }))
      .filter(({ e }) => e.to === 'api' && e.from !== 'dev')
      .map(({ end }) => `${end?.x},${end?.y}`);
    expect(new Set(ends).size).toBe(1);
  });
});

describe('drawFlow', () => {
  it('draws the subset and survives the sanitizer unchanged', () => {
    const drawn = drawFlow(CLUSTER, AREA);
    if (drawn === undefined) throw new Error('no drawing');
    const clean = sanitizeSvg(drawn.svg);
    expect(clean.error).toBeUndefined();
    expect(clean.removed).toEqual([]);
    expect(drawn.svg).toContain('CONTROL PLANE');
    expect(drawn.svg.match(/class="fl-node/g)?.length).toBe(11);
    // The node with the most links stands out.
    expect(drawn.svg).toContain('fl-node fl-hub');
  });

  it('escapes labels: markup in a label stays text', () => {
    const drawn = drawFlow('flowchart LR\n  a["<b>x</b> & y"] -->|"<i>"| b', AREA);
    expect(drawn?.svg).toContain('&lt;b&gt;x&lt;/b&gt; &amp; y');
    expect(drawn?.svg).not.toContain('<b>');
    expect(drawn?.svg).not.toContain('<i>');
  });

  it('hands other sources back to Mermaid', () => {
    expect(drawFlow('sequenceDiagram\n  a->>b: hi', AREA)).toBeUndefined();
    expect(drawFlow('flowchart LR\n  a --> b\n  class a big', AREA)).toBeUndefined();
  });

  it('widens a short chain to use the width of the slide', () => {
    const short = drawFlow('flowchart LR\n  a --> b --> c', AREA);
    expect((short?.width ?? 0) / (short?.height ?? 1)).toBeGreaterThan(3);
  });
});
