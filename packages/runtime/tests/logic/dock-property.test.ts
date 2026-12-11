import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { type Zone, grow, mirror, movePanel, setEdge, splitOf } from '../../src/logic/dock';
import { PRESET_NAMES } from '../../src/logic/layout';
import { effectiveTree } from '../../src/logic/layout-model';
import {
  type LayoutTree,
  PANEL_IDS,
  PRESET_TREES,
  type PanelId,
  panelsOf,
  parseTree,
} from '../../src/logic/layout-tree';
import type { SettingId } from '../../src/logic/settings';

const panel = fc.constantFrom(...PANEL_IDS);
const zone = fc.constantFrom<Zone>('left', 'right', 'top', 'bottom', 'center');
const op: fc.Arbitrary<Op> = fc.oneof(
  fc.record({
    k: fc.constant('move' as const),
    p: panel,
    t: fc.option(panel),
    z: zone,
    // A place among the tabs, as a drop on a tab bar gives it.
    i: fc.option(fc.integer({ min: 0, max: 5 })),
  }),
  fc.record({ k: fc.constant('edge' as const), p: panel, e: fc.integer({ min: 0, max: 100 }) }),
  fc.record({ k: fc.constant('grow' as const), p: panel, d: fc.integer({ min: -30, max: 30 }) }),
  fc.record({ k: fc.constant('mirror' as const) }),
);

/** One step of a presenter: a drop, a line moved, a part grown or the sides swapped. */
type Op =
  | { k: 'move'; p: PanelId; t: PanelId | null; z: Zone; i: number | null }
  | { k: 'edge'; p: PanelId; e: number }
  | { k: 'grow'; p: PanelId; d: number }
  | { k: 'mirror' };

function apply(tree: LayoutTree, o: Op): LayoutTree {
  if (o.k === 'move') return movePanel(tree, o.p, o.t, o.z, o.i ?? undefined) ?? tree;
  if (o.k === 'mirror') return mirror(tree);
  if (o.k === 'grow') return grow(tree, o.p, 'row', o.d);
  const at = splitOf(tree, o.p, 'row') ?? splitOf(tree, o.p, 'column');
  return at === null ? tree : setEdge(tree, at.path, Math.max(0, at.index - 1), o.e);
}

const sorted = (ps: readonly PanelId[]): string => [...ps].sort().join(' ');

describe('docking keeps every panel', () => {
  it('after any sequence of moves each placed panel is there exactly once and nothing is lost', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...PRESET_NAMES),
        fc.array(op, { maxLength: 25 }),
        (name, ops) => {
          let tree = PRESET_TREES[name];
          let placed = new Set(panelsOf(tree.root));
          for (const o of ops) {
            tree = apply(tree, o);
            expect(parseTree(JSON.parse(JSON.stringify(tree)))).not.toBeNull();
            const now = panelsOf(tree.root);
            expect(new Set(now).size).toBe(now.length);
            // A move may place a panel that was not placed, never take one away.
            if (o.k === 'move' && now.includes(o.p)) placed.add(o.p);
            expect(sorted(now)).toBe(sorted([...placed]));
            placed = new Set(now);
          }
        },
      ),
      { numRuns: 400 },
    );
  });

  it('draws exactly the panels that are switched on, whatever the stored tree', () => {
    const flags = fc.record({
      showCurrent: fc.constantFrom('on', 'off'),
      nextPreview: fc.constantFrom('on', 'off'),
      showNotes: fc.constantFrom('on', 'off'),
      showSlides: fc.constantFrom('on', 'off'),
    });
    fc.assert(
      fc.property(fc.array(op, { maxLength: 15 }), flags, (ops, f) => {
        if (f.showCurrent === 'off' && f.nextPreview === 'off' && f.showNotes === 'off') return;
        const tree = ops.reduce(apply, PRESET_TREES['notes-first']);
        const values: Record<string, string> = {
          layout: 'custom',
          previewSide: 'left',
          splitX: '65',
          splitY: '35',
          showTimer: 'on',
          dock: JSON.stringify(tree),
          ...f,
        };
        const drawn = panelsOf(effectiveTree((id: SettingId) => values[id] ?? '').root);
        expect(new Set(drawn).size).toBe(drawn.length);
        const on: [PanelId, string][] = [
          ['current', f.showCurrent],
          ['next', f.nextPreview],
          ['notes', f.showNotes],
        ];
        for (const [p, v] of on) expect(drawn.includes(p), p).toBe(v === 'on');
        if (f.showSlides === 'off') expect(drawn).not.toContain('slides');
      }),
      { numRuns: 300 },
    );
  });

  it('keeps the tools with the current slide and lists tabs in a fixed order', () => {
    const t = movePanel(PRESET_TREES['notes-first'], 'next', 'current', 'center')!;
    expect(JSON.stringify(t)).toContain('"area":["current","next","tools"]');
    const tools = movePanel(PRESET_TREES['notes-first'], 'tools', 'notes', 'center')!;
    expect(JSON.stringify(tools)).not.toContain('"area":["notes","tools"]');
    expect(panelsOf(tools.root)).toContain('tools');
  });
});
