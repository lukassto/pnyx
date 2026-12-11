import { describe, expect, it } from 'vitest';
import { parseFlow } from '../../src/diagram/flow-parse';
import type { FlowGraph } from '../../src/diagram/flow-types';

const graph = (source: string): FlowGraph => {
  const parsed = parseFlow(source);
  if (!parsed.ok) throw new Error(parsed.reason);
  return parsed.graph;
};

const CLUSTER = `flowchart LR
  subgraph cp[Control plane]
    direction TB
    sched[Scheduler] --> api[API server]
    ctrl[Controller manager] --> api
    api --> etcd[(etcd)]
  end
  subgraph n1 [Node 1]
    k1[kubelet] --> p1([Pod web])
    k1 -- runs --> p2{Pod web}
  end
  api --> k1
  dev[kubectl apply] --> cp`;

describe('parseFlow', () => {
  it('reads nodes, shapes, groups and their direction', () => {
    const g = graph(CLUSTER);
    expect(g.direction).toBe('LR');
    expect(g.groups).toEqual([
      { id: 'cp', label: 'Control plane', parent: undefined, direction: 'TB' },
      { id: 'n1', label: 'Node 1', parent: undefined, direction: undefined },
    ]);
    const byId = new Map(g.nodes.map((n) => [n.id, n]));
    expect(byId.get('api')).toEqual({ id: 'api', label: 'API server', shape: 'rect', group: 'cp' });
    expect(byId.get('etcd')?.shape).toBe('cylinder');
    expect(byId.get('p1')?.shape).toBe('stadium');
    expect(byId.get('p2')?.shape).toBe('diamond');
    expect(byId.get('dev')?.group).toBeUndefined();
    expect(byId.has('cp')).toBe(false);
  });

  it('keeps a node in the first group that names it', () => {
    const g = graph(CLUSTER);
    expect(g.nodes.find((n) => n.id === 'k1')?.group).toBe('n1');
    expect(g.edges).toContainEqual({
      from: 'dev',
      to: 'cp',
      label: undefined,
      line: 'solid',
      head: { start: false, end: true },
    });
  });

  it('reads every link form with labels', () => {
    const g = graph(`flowchart TD
  a & b -.-> c ==> d
  x -->|yes| y; y --- z
  p -- in text --> q
  r <--> s
  t -. maybe .-> u
  v == heavy ==> w`);
    const link = (from: string, to: string) => g.edges.find((e) => e.from === from && e.to === to);
    expect(g.direction).toBe('TB');
    expect(link('a', 'c')?.line).toBe('dotted');
    expect(link('b', 'c')?.line).toBe('dotted');
    expect(link('c', 'd')?.line).toBe('thick');
    expect(link('x', 'y')?.label).toBe('yes');
    expect(link('y', 'z')?.head).toEqual({ start: false, end: false });
    expect(link('p', 'q')?.label).toBe('in text');
    expect(link('r', 's')?.head).toEqual({ start: true, end: true });
    expect(link('t', 'u')).toMatchObject({ label: 'maybe', line: 'dotted' });
    expect(link('v', 'w')).toMatchObject({ label: 'heavy', line: 'thick' });
  });

  it('keeps quoted labels with brackets as text', () => {
    const g = graph('flowchart LR\n  a["list [a, b] <b>"] --> b');
    expect(g.nodes[0]?.label).toBe('list [a, b] <b>');
  });

  it('hands sources outside the subset back with a reason', () => {
    for (const source of [
      'sequenceDiagram\n  a->>b: hi',
      'flowchart LR\n  a --> b\n  class a big',
      'flowchart LR\n  subgraph g\n  a --> b',
      'flowchart LR\n  end',
      'flowchart LR\n  a --> ???',
      'flowchart LR',
    ])
      expect(parseFlow(source).ok).toBe(false);
  });

  it('reads hostile runs of spaces and tabs in linear time', () => {
    const run = ' \t'.repeat(20_000);
    const started = Date.now();
    for (const line of [
      `subgraph ${run}x`,
      `-[${run}`,
      `a --${run}`,
      `a ==${run}b`,
      `a -.${run}`,
      `a -->|${run}`,
    ])
      parseFlow(`flowchart LR\n${line}`);
    parseFlow(`flowchart${run}LR${run}x`);
    expect(Date.now() - started).toBeLessThan(500);
  });

  it('refuses more nodes than the diagram limit', () => {
    const lines = Array.from({ length: 45 }, (_, i) => `  n${i} --> n${i + 1}`);
    expect(parseFlow(`flowchart LR\n${lines.join('\n')}`)).toEqual({
      ok: false,
      reason: 'too many nodes',
    });
  });
});
