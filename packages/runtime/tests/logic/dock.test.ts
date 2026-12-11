import { describe, expect, it } from 'vitest';
import {
  closePanel,
  grow,
  mirror,
  movePanel,
  normalize,
  removePanel,
  setEdge,
  splitOf,
  visible,
} from '../../src/logic/dock';
import { pageEdgeAt, previewBox, zoneAt } from '../../src/logic/dock-zone';
import { PRESET_TREES, type LayoutTree, panelsOf, parseTree } from '../../src/logic/layout-tree';

const balanced = PRESET_TREES.balanced;
const box = { left: 0, top: 0, width: 400, height: 200 };

describe('docking a panel', () => {
  it('puts the notes on the left edge of the page as a quarter, and the tree stays valid', () => {
    const moved = movePanel(balanced, 'notes', null, 'left')!;
    expect(parseTree(moved)).not.toBeNull();
    const root = moved.root as { dir: string; parts: { ratio: number; node: unknown }[] };
    expect(root.dir).toBe('row');
    expect(root.parts[0]).toEqual({ ratio: 25, node: { area: ['notes'] } });
    // The slide list stayed where it was, now alone below the next slide.
    expect(panelsOf(moved.root)).toEqual(['notes', 'current', 'tools', 'next', 'slides']);
  });
  it('splits an area in half beside a panel, and stacks into it as a tab in the middle', () => {
    const below = movePanel(balanced, 'slides', 'current', 'bottom')!;
    expect(splitOf(below, 'slides', 'column')).not.toBeNull();
    const tab = movePanel(balanced, 'next', 'notes', 'center')!;
    expect(panelsOf(tab.root)).toContain('next');
    expect(JSON.stringify(tab)).toContain('"area":["next","notes","slides"]');
  });
  it('refuses a move onto itself or one that changes nothing', () => {
    expect(movePanel(balanced, 'notes', 'notes', 'left')).toBeNull();
    const once = movePanel(balanced, 'notes', null, 'left')!;
    expect(movePanel(once, 'notes', null, 'left')).toBeNull();
  });
  it('places a panel that was not placed, such as the timer', () => {
    const moved = movePanel(balanced, 'timer', 'next', 'bottom')!;
    expect(panelsOf(moved.root)).toContain('timer');
  });
  it('folds empty areas and one-part splits away when a panel leaves', () => {
    const single: LayoutTree = {
      v: 1,
      root: {
        dir: 'row',
        parts: [
          { ratio: 50, node: { area: ['notes'] } },
          { ratio: 50, node: { area: ['next'] } },
        ],
      },
    };
    expect(removePanel(single.root, 'next')).toEqual({ area: ['notes'] });
    expect(closePanel({ v: 1, root: { area: ['notes'] } }, 'notes')).toBeNull();
  });
  it('keeps ratios whole and adding up to 100', () => {
    expect(normalize([1, 1, 1])).toEqual([34, 33, 33]);
    expect(normalize([70, 10]).reduce((a, b) => a + b)).toBe(100);
  });
});

describe('editing a docked tree', () => {
  it('mirrors every row and leaves columns alone', () => {
    const m = mirror(balanced);
    expect(panelsOf(m.root)[0]).toBe('next');
    expect(mirror(m)).toEqual(balanced);
  });
  it('moves the line between two parts and keeps each part at least 10 percent', () => {
    const t = setEdge(balanced, [], 0, 40);
    expect(
      (t.root as { readonly parts: readonly { readonly ratio: number }[] }).parts.map(
        (p) => p.ratio,
      ),
    ).toEqual([40, 60]);
    const edge = setEdge(balanced, [], 0, 99);
    expect(
      (edge.root as { readonly parts: readonly { readonly ratio: number }[] }).parts[1]!.ratio,
    ).toBe(10);
  });
  it('grows the part of a panel by a step, from its neighbour', () => {
    const t = grow(PRESET_TREES['notes-first'], 'current', 'row', 5);
    expect(
      (t.root as { readonly parts: readonly { readonly ratio: number }[] }).parts.map(
        (p) => p.ratio,
      ),
    ).toEqual([33, 39, 28]);
  });
  it('takes switched-off panels out without changing the stored tree', () => {
    expect(panelsOf(visible(balanced, ['next'])!.root)).not.toContain('next');
    expect(visible({ v: 1, root: { area: ['notes'] } }, ['notes'])).toBeNull();
  });
});

describe('drop zones', () => {
  it('stack in the middle and dock at the nearest edge elsewhere', () => {
    expect(zoneAt(200, 100, box)).toBe('center');
    expect(zoneAt(10, 100, box)).toBe('left');
    expect(zoneAt(395, 100, box)).toBe('right');
    expect(zoneAt(200, 5, box)).toBe('top');
    expect(zoneAt(200, 195, box)).toBe('bottom');
  });
  it('find the page edges and draw where the panel lands', () => {
    expect(pageEdgeAt(5, 100, box)).toBe('left');
    expect(pageEdgeAt(200, 100, box)).toBeNull();
    expect(previewBox(box, 'right', false)).toEqual({ left: 200, top: 0, width: 200, height: 200 });
    expect(previewBox(box, 'left', true).width).toBe(100);
    expect(previewBox(box, 'center', false)).toEqual(box);
  });
});
