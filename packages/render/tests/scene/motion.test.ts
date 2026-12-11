import { describe, expect, it } from 'vitest';
import type { SceneFields } from '@pnyx/core';
import { buildScene } from '../../src/scene/build';
import { compilePacket, lightFrames } from '../../src/scene/motion';
import { resolveTimeline } from '../../src/scene/states';
import { CYCLE } from './helpers';

const model = (extra: Partial<SceneFields> = {}) => buildScene({ ...CYCLE, ...extra });

describe('packets compiled to CSS motion', () => {
  it('joins the edges of a cycle into one track that visits every node in order', () => {
    const p = model().packets[0];
    const visits = p?.tracks[0]?.visits.map((v) => v.node);
    expect(visits).toEqual(['a', 'b', 'c', 'd', 'e', 'a']);
    const at = p?.tracks[0]?.visits.map((v) => v.at) ?? [];
    expect(at).toEqual([...at].sort((x, y) => x - y));
    expect(p?.tracks[0]?.d).toMatch(/^M[\d. LC-]+$/);
  });
  it('runs an edge backwards when the path goes against it', () => {
    const m = model({ packets: [{ id: 'back', path: ['b', 'a'] }] });
    const track = m.packets[0]?.tracks[0];
    expect(track?.visits.map((v) => v.node)).toEqual(['b', 'a']);
    expect(track?.d.startsWith(`M${m.placement.boxes.get('b')?.x}`)).toBe(true);
  });
  it('waits at every node for `dwell` and lights each node in a window inside the cycle', () => {
    const fast = model().packets[0]?.motion;
    const slow = model({ packets: [{ id: 'dot', path: ['a', 'b', 'c'], dwell: 1000 }] }).packets[0]
      ?.motion;
    expect(slow?.cycleMs).toBeGreaterThan(2000);
    expect(fast?.iterations).toBe('infinite');
    for (const windows of fast?.lights.values() ?? [])
      for (const [s, e] of windows) {
        expect(s).toBeGreaterThanOrEqual(0);
        expect(e).toBeLessThanOrEqual(1);
        expect(e).toBeGreaterThanOrEqual(s);
      }
  });
  it('spreads copies over the cycle and puts the trail behind', () => {
    const m = model({
      packets: [{ id: 'dot', path: ['a', 'b', 'c', 'd', 'e', 'a'], count: 3, trail: 2 }],
    });
    const runners = m.packets[0]?.motion.runners ?? [];
    expect(runners).toHaveLength(9);
    expect(runners.filter((r) => r.scale === 1).map((r) => r.delayMs)).toHaveLength(3);
    expect(Math.max(...runners.map((r) => r.scale))).toBe(1);
    expect(Math.min(...runners.map((r) => r.scale))).toBeGreaterThan(0);
  });
  it('plays the path and the alternative on every other lap of one cycle', () => {
    const m = buildScene({
      nodes: [
        { id: 's', at: [100, 200] },
        { id: 'up', at: [500, 80] },
        { id: 'down', at: [500, 320] },
        { id: 'e', at: [900, 200] },
      ],
      edges: [
        { from: 's', to: 'up' },
        { from: 's', to: 'down' },
        { from: 'up', to: 'e' },
        { from: 'down', to: 'e' },
      ],
      packets: [{ id: 'p', mode: 'alternate', path: ['s', 'up', 'e'], alt: ['s', 'down', 'e'] }],
    });
    const motion = m.packets[0]?.motion;
    expect(motion?.frames).toHaveLength(2);
    expect(motion?.frames[1]?.[0]).toContain('opacity:0');
    const [up] = motion?.lights.get('up') ?? [];
    const [down] = motion?.lights.get('down') ?? [];
    expect(up?.[1] ?? 1).toBeLessThanOrEqual(down?.[0] ?? 0);
  });
  it('plays once and fades out with mode once', () => {
    const p = model().packets[0];
    const once = compilePacket({ id: 'x', path: ['a', 'b'], mode: 'once' }, p?.tracks ?? []);
    expect(once?.iterations).toBe('1');
    expect(once?.frames[0]?.at(-1)).toContain('opacity:0');
  });
  it('writes light keyframes from windows, even for a window at the very start', () => {
    expect(lightFrames([[0, 0.2]])).toMatch(
      /^0%\{opacity:0\}.*20%\{opacity:1\}.*100%\{opacity:0\}$/,
    );
  });
});

describe('the timeline', () => {
  it('shows what no step shows from the start, reveals, hides and lights per step', () => {
    const t = resolveTimeline({
      ...CYCLE,
      caption: 'Start',
      steps: [
        { show: ['back'], caption: 'One' },
        { highlight: ['c'] },
        { hide: ['back'], play: ['dot'] },
      ],
    });
    expect(t.count).toBe(3);
    expect(t.parts.get('back')?.map((s) => s.shown)).toEqual([false, true, true, false]);
    expect(t.parts.get('c')?.map((s) => s.lit)).toEqual([false, false, true, false]);
    expect(t.parts.get('a')?.every((s) => s.shown)).toBe(true);
    expect(t.caption.map((i) => t.captions[i])).toEqual(['Start', 'One', 'One', 'One']);
    expect(t.playFrom.get('dot')).toBe(3);
    expect(t.exportAt).toBe(3);
  });
  it('exports a chosen step and keeps the number inside the steps', () => {
    expect(resolveTimeline({ ...CYCLE, steps: [{}, {}], export: 1 }).exportAt).toBe(1);
    expect(resolveTimeline({ ...CYCLE, steps: [{}], export: 9 }).exportAt).toBe(1);
  });
});
