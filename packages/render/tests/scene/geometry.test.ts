import { describe, expect, it } from 'vitest';
import type { SceneFields } from '@pnyx/core';
import { placeScene } from '../../src/scene/place';
import type { Box } from '../../src/scene/place';
import { edgePoint, routeEdge, segLength } from '../../src/scene/route';
import { CYCLE } from './helpers';

const box = (x: number, y: number, shape: Box['shape'] = 'rect', w = 200, h = 100): Box => ({
  x,
  y,
  w,
  h,
  shape,
});
const within = (b: Box, w: number, h: number): boolean =>
  b.x - b.w / 2 >= 0 && b.y - b.h / 2 >= 0 && b.x + b.w / 2 <= w && b.y + b.h / 2 <= h;

describe('placement', () => {
  it('puts a row through the middle, evenly, inside the canvas', () => {
    const p = placeScene(CYCLE);
    const xs = [...p.boxes.values()].map((b) => b.x);
    expect(new Set([...p.boxes.values()].map((b) => b.y))).toEqual(new Set([p.h / 2]));
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    for (const b of p.boxes.values()) expect(within(b, p.w, p.h)).toBe(true);
  });
  it.each(['ring', 'grid'] as const)(
    'keeps every node of a %s inside the canvas without overlap',
    (layout) => {
      const nodes = Array.from({ length: 8 }, (_v, i) => ({ id: `n${i}` }));
      const p = placeScene({ layout, nodes });
      const list = [...p.boxes.values()];
      for (const b of list) expect(within(b, p.w, p.h)).toBe(true);
      for (const a of list)
        for (const b of list)
          if (a !== b)
            expect(
              Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2,
            ).toBe(true);
    },
  );
  it('places nodes in their lane and lets `at` win in every layout', () => {
    const p = placeScene({
      layout: 'lanes',
      lanes: [
        { id: 'top', label: 'Top' },
        { id: 'low', label: 'Low' },
      ],
      nodes: [
        { id: 'a', lane: 'top' },
        { id: 'b', lane: 'low' },
        { id: 'c', at: [10, 20] },
      ],
    });
    const top = p.bands.get('top');
    expect(p.boxes.get('a')?.y).toBe((top?.y ?? 0) + (top?.h ?? 0) / 2);
    expect(p.boxes.get('b')?.y).toBeGreaterThan(p.boxes.get('a')?.y ?? 0);
    expect(p.boxes.get('c')).toMatchObject({ x: 10, y: 20 });
  });
  it('is deterministic', () => {
    expect(placeScene(CYCLE as SceneFields)).toEqual(placeScene(CYCLE as SceneFields));
  });
});

describe('routing', () => {
  it('ends a line outside both nodes, on the side that faces the other', () => {
    const a = box(100, 100);
    const b = box(500, 100);
    const r = routeEdge({ from: 'a', to: 'b' }, a, b, 400);
    const first = r.segs[0];
    expect(first?.a.x).toBeGreaterThan(a.x + a.w / 2);
    expect(r.segs.at(-1)?.b.x).toBeLessThan(b.x - b.w / 2);
    expect(r.length).toBeCloseTo(400 - 200 - 20, 0);
  });
  it('meets a circle and a diamond at their outline, not their box', () => {
    const c = box(0, 0, 'circle', 100, 100);
    const p = edgePoint(c, { x: 100, y: 100 });
    expect(Math.hypot(p.x, p.y)).toBeCloseTo(60, 0);
    const d = box(0, 0, 'diamond', 100, 100);
    const q = edgePoint(d, { x: 100, y: 100 });
    expect(Math.abs(q.x) + Math.abs(q.y)).toBeLessThan(100);
  });
  it('bends once: a decision leaves through top or bottom, other nodes through their side', () => {
    const gate = box(100, 200, 'diamond');
    const yes = box(500, 60);
    const r = routeEdge({ from: 'gate', to: 'yes', route: 'orthogonal' }, gate, yes, 400);
    expect(r.segs).toHaveLength(2);
    expect(r.segs[0]?.a.x).toBe(100);
    expect(r.segs[0]?.a.y).toBeLessThan(200);
    const side = routeEdge(
      { from: 'a', to: 'b', route: 'orthogonal' },
      box(100, 60),
      box(500, 300),
      400,
    );
    expect(side.segs[0]?.a.y).toBe(60);
  });
  it('keeps a loop inside the canvas', () => {
    const over = routeEdge(
      { from: 'a', to: 'b', route: 'arc-over' },
      box(100, 80),
      box(1400, 80),
      300,
    );
    const seg = over.segs[0];
    expect(seg?.k).toBe('C');
    if (seg?.k === 'C') expect(seg.c1.y).toBeGreaterThanOrEqual(4);
    const under = routeEdge(
      { from: 'a', to: 'b', route: 'arc-under' },
      box(100, 250),
      box(1400, 250),
      300,
    );
    const low = under.segs[0];
    if (low?.k === 'C') expect(low.c1.y).toBeLessThanOrEqual(296);
  });
  it('measures a curve close to its true length', () => {
    const r = routeEdge({ from: 'a', to: 'b', route: 'curve' }, box(0, 0), box(800, 0), 400);
    const seg = r.segs[0];
    expect(seg !== undefined && segLength(seg)).toBeGreaterThan(560);
  });
});
