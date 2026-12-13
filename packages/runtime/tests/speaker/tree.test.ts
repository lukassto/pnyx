import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { PRESETS, withMarks } from '../../src/speaker/logic/presets';
import {
  type Drop,
  type Node,
  PANELS,
  type Panel,
  dropPanel,
  evenOut,
  isSplit,
  mirror,
  nodeAt,
  panelsIn,
  prune,
  readNode,
  withRatios,
} from '../../src/speaker/logic/tree';

const sorted = (n: Node | null) => (n ? panelsIn(n).sort() : []);

function sumsOk(n: Node): boolean {
  if (!isSplit(n)) return n.area.length > 0;
  const sum = n.parts.reduce((a, p) => a + p.ratio, 0);
  return n.parts.length >= 2 && Math.abs(sum - 100) < 0.01 && n.parts.every((p) => sumsOk(p.node));
}

describe('presets', () => {
  it('place every panel at most once and include the three new ones', () => {
    for (const [id, t] of Object.entries(PRESETS)) {
      const ids = panelsIn(t);
      expect(new Set(ids).size, id).toBe(ids.length);
    }
    expect(Object.keys(PRESETS)).toEqual(
      expect.arrayContaining(['notes-left', 'minimal', 'ultra']),
    );
    expect(Object.keys(PRESETS)).toHaveLength(11);
  });
});

describe('tree operations', () => {
  const t = PRESETS['notes-first']!;

  it('prunes panels and collapses single parts', () => {
    const p = prune(t, (id) => id !== 'next' && id !== 'slides');
    expect(sorted(p)).toEqual(['current', 'marks', 'notes']);
    expect(prune(t, () => false)).toBeNull();
  });

  it('mirrors rows only and twice gives the tree back', () => {
    expect(mirror(mirror(t))).toEqual(t);
    expect(panelsIn(mirror(t))[0]).toBe('next');
  });

  it('reads a node by path and replaces ratios', () => {
    expect(nodeAt(t, '2.')).toMatchObject({ dir: 'column' });
    expect(nodeAt(t, '9.')).toBeNull();
    const r = withRatios(t, '2.', [50, 50]);
    expect(
      (nodeAt(r, '2.') as { readonly parts: readonly { ratio: number }[] }).parts.map(
        (p) => p.ratio,
      ),
    ).toEqual([50, 50]);
    const e = evenOut(t, '', 0);
    expect(
      (e as { readonly parts: readonly { ratio: number }[] }).parts.map((p) => p.ratio),
    ).toEqual([36, 36, 28]);
  });

  it('docks at the page edge, beside an area, as a tab and in a tab row', () => {
    const left = dropPanel(t, 'next', { z: 'page-left' })!;
    expect(isSplit(left) && left.parts[0]!.ratio).toBe(30);
    expect(panelsIn(left)[0]).toBe('next');
    const beside = dropPanel(t, 'slides', { z: 'bottom', anchor: 'current' })!;
    expect(nodeAt(beside, '0.')).toEqual({
      dir: 'column',
      parts: [
        { ratio: 50, node: { area: ['current'] } },
        { ratio: 50, node: { area: ['slides'] } },
      ],
    });
    const tab = dropPanel(t, 'next', { z: 'center', anchor: 'notes' })!;
    expect(panelsIn(tab)).toContain('next');
    const row = dropPanel(t, 'slides', {
      z: 'tabs',
      anchor: 'notes',
      order: ['notes', 'marks'],
      idx: 0,
    })!;
    expect(panelsIn(row).slice(1, 4)).toEqual(['slides', 'notes', 'marks']);
    expect(dropPanel(t, 'notes', { z: 'left', anchor: 'notes' })).toBeNull();
  });

  it('reads saved trees, drops unknown panels and adds marks to older ones', () => {
    const old = {
      dir: 'row',
      parts: [
        { ratio: 40, node: { area: ['current', 'tools'] } },
        { ratio: 60, node: { area: ['notes', 'slides'] } },
      ],
    };
    const n = withMarks(readNode(old)!);
    expect(panelsIn(n)).toEqual(['current', 'notes', 'marks', 'slides']);
    expect(
      readNode({
        dir: 'col',
        parts: [
          { r: 50, n: { area: ['next'] } },
          { r: 50, n: { area: ['next'] } },
        ],
      }),
    ).toEqual({ area: ['next'] });
    expect(readNode('x')).toBeNull();
  });
});

const panel = fc.constantFrom<Panel>(...PANELS);
const zone = fc.constantFrom(
  'left',
  'right',
  'top',
  'bottom',
  'center',
  'page-left',
  'page-right',
  'page-top',
  'page-bottom',
);
const preset = fc.constantFrom(...Object.keys(PRESETS));

describe('docking keeps the tree valid', () => {
  it('never loses or doubles a panel and keeps ratios summing to 100', () => {
    fc.assert(
      fc.property(preset, fc.array(fc.tuple(panel, panel, zone), { maxLength: 12 }), (p, moves) => {
        let tree: Node = PRESETS[p]!;
        const before = sorted(tree);
        for (const [id, anchor, z] of moves) {
          if (!panelsIn(tree).includes(id) || !panelsIn(tree).includes(anchor)) continue;
          const d: Drop = z.startsWith('page-') ? ({ z } as Drop) : { z, anchor };
          tree = dropPanel(tree, id, d) ?? tree;
          expect(sorted(tree)).toEqual(before);
          expect(sumsOk(tree)).toBe(true);
        }
      }),
      { numRuns: 300 },
    );
  });
});
