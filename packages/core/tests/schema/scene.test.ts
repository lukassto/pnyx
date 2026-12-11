import { describe, expect, it } from 'vitest';
import { parseDeck } from '../../src/parse/parse-deck';
import { validateSlide } from '../../src/validate/slide';
import { VALID_SLIDES } from '../fixtures/slides';

const base = (): Record<string, unknown> => structuredClone(VALID_SLIDES.scene);
const codes = (slide: Record<string, unknown>): string[] => {
  const r = validateSlide(slide, 1);
  return r.ok ? [] : r.error.map((i) => i.code);
};
const nodes = (n: number) =>
  Array.from({ length: n }, (_v, i) => ({ id: `n${i}`, label: `Node ${i}` }));

describe('the scene slide', () => {
  it('accepts the fixture, with a cycle among its edges', () => {
    expect(codes(base())).toEqual([]);
  });
  it('builds in a strict deck: a scene is data, not code', () => {
    const r = parseDeck(
      `---\ntitle: T\nschemaVersion: 1\n---\n\n::: scene\nnodes:\n  - { id: a, label: A, at: [100, 100] }\n:::\n`,
    );
    expect(r.ok && r.value.deck.meta.trust).toBeUndefined();
    expect(r.ok).toBe(true);
  });
  it('reports an unknown node, lane, part or packet with the known ids', () => {
    const s = base();
    s.edges = [{ from: 'ask', to: 'nowhere' }];
    s.packets = [];
    s.steps = [{ show: ['ghost'] }, { play: ['missing'] }];
    expect(codes(s).filter((c) => c === 'E_SCHEMA_SCENE_REF')).toHaveLength(3);
    const lane = base();
    lane.nodes = [{ id: 'a', lane: 'top' }];
    lane.edges = [];
    lane.packets = [];
    lane.steps = [];
    expect(codes(lane)).toEqual(['E_SCHEMA_SCENE_REF']);
  });
  it('refuses an id used twice across nodes, groups and packets', () => {
    const s = base();
    s.groups = [{ id: 'ask', nodes: ['act'] }];
    expect(codes(s)).toContain('E_SCHEMA_SCENE_DUPLICATE_ID');
  });
  it('needs an edge between every two nodes a packet passes, in either direction', () => {
    const s = base();
    s.packets = [{ id: 'dot', path: ['ask', 'check'] }];
    expect(codes(s)).toEqual([]);
    s.edges = [{ from: 'ask', to: 'act' }];
    expect(codes(s)).toEqual(['E_SCHEMA_SCENE_ROUTE']);
    const alt = base();
    alt.packets = [{ id: 'dot', path: ['ask', 'act'], mode: 'alternate' }];
    expect(codes(alt)).toEqual(['E_SCHEMA_SCENE_ROUTE']);
  });
  it('refuses two drivers and a slider step without a slider', () => {
    const s = { ...base(), drive: 'auto', build: 'items' };
    expect(codes(s)).toContain('E_SCHEMA_SCENE_DRIVE');
    const slider = base();
    slider.steps = [{ slider: 20 }];
    expect(codes(slider)).toEqual(['E_SCHEMA_SCENE_STEP']);
    slider.nodes = [
      ...(slider.nodes as object[]),
      { id: 'cmp', shape: 'slider', before: { label: 'Old' }, after: { label: 'New' } },
    ];
    expect(codes(slider)).toEqual([]);
  });
  it('needs lanes for the lanes layout', () => {
    expect(codes({ ...base(), layout: 'lanes' })).toContain('E_SCHEMA_SCENE_LAYOUT');
  });
});

describe('the scene refuses what could break the page', () => {
  it('keeps ids to slugs, so no id can carry markup or a selector', () => {
    for (const id of ['<script>', 'a"b', 'a b', 'A', '-a', 'a]{}', 'x'.repeat(40)]) {
      const s = base();
      s.nodes = [{ id, label: 'X' }];
      s.edges = [];
      s.packets = [];
      s.steps = [];
      expect(codes(s).length, id).toBeGreaterThan(0);
    }
  });
  it('keeps text to the inline subset and images inside the deck folder', () => {
    const s = base();
    s.nodes = [{ id: 'a', label: '<img src=x onerror=alert(1)>' }];
    s.edges = [];
    s.packets = [];
    s.steps = [];
    expect(codes(s)).toContain('E_SCHEMA_HTML_NOT_ALLOWED');
    for (const image of [
      '../secret.png',
      '/etc/passwd',
      'https://example.org/a.png',
      'javascript:alert(1)',
    ]) {
      s.nodes = [{ id: 'a', shape: 'image', image }];
      expect(codes(s), image).toContain('E_SCHEMA_UNSAFE_PATH');
    }
  });
  it('caps counts, sizes and numbers', () => {
    const s = base();
    s.nodes = nodes(25);
    s.edges = [];
    s.packets = [];
    s.steps = [];
    expect(codes(s)).toContain('E_SCHEMA_TOO_MANY_ITEMS');
    s.nodes = [{ id: 'a', at: [1e9, -1e9], size: [1e6, 0] }];
    expect(codes(s).filter((c) => c === 'E_SCHEMA_OUT_OF_RANGE').length).toBeGreaterThanOrEqual(3);
    for (const field of [{ canvas: { w: 10, h: 10 } }, { interval: 10 }, { export: 99 }])
      expect(codes({ ...base(), ...field }).length, JSON.stringify(field)).toBeGreaterThan(0);
    const packet = base();
    packet.packets = [{ id: 'dot', path: ['ask', 'act'], count: 99, trail: 50, speed: 1e9 }];
    expect(codes(packet).length).toBeGreaterThanOrEqual(3);
  });
  it('refuses unknown fields, so a typo never passes silently', () => {
    expect(codes({ ...base(), script: 'x' })).toContain('E_SCHEMA_UNKNOWN_FIELD');
    const s = base();
    s.nodes = [{ id: 'a', onclick: 'x' }];
    s.edges = [];
    s.packets = [];
    s.steps = [];
    expect(codes(s)).toContain('E_SCHEMA_UNKNOWN_FIELD');
  });
});
