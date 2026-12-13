import { describe, expect, it } from 'vitest';
import { MEMBERS, PRESETS, PRESET_NAMES, isMode } from '../../src/logic/layout';
import {
  PRESET_TREES,
  drawn,
  panelsOf,
  parseTree,
  splitThroughTree,
  treeOf,
  withRatio,
} from '../../src/logic/layout-tree';

const area = (...panels: string[]) => ({ area: panels });
const part = (ratio: number, node: unknown) => ({ ratio, node });
const row = (...parts: unknown[]) => ({ dir: 'row', parts });

describe('preset trees', () => {
  it('are valid and place the panels each preset shows', () => {
    for (const name of PRESET_NAMES) {
      const tree = PRESET_TREES[name];
      expect(parseTree(JSON.parse(JSON.stringify(tree))), name).not.toBeNull();
      const p = PRESETS[name];
      const placed = panelsOf(tree.root);
      expect(placed.includes('current'), name).toBe(p.showCurrent === 'on');
      expect(placed.includes('next'), name).toBe(p.nextPreview === 'on');
      expect(placed.includes('notes'), name).toBe(p.showNotes === 'on');
    }
  });
  it('give the values of the preset back when read for drawing', () => {
    // The modes are trees of their own; their values only serve the one-column page and Split.
    for (const name of PRESET_NAMES.filter((n) => !isMode(n))) {
      const d = drawn(PRESET_TREES[name]);
      const p = PRESETS[name];
      if (p.showCurrent === 'on' && d.splitX !== null) expect(d.splitX).toBe(Number(p.splitX));
      if (p.nextPreview === 'on' && p.showNotes === 'on') expect(d.splitY).toBe(Number(p.splitY));
      expect(d.side).toBe('left');
    }
    expect(MEMBERS).toHaveLength(5);
  });
  it('draw Notes first with the notes in the middle and Mark with the slide largest', () => {
    const notes = PRESET_TREES['notes-first'].root as {
      readonly parts: readonly { readonly ratio: number; readonly node: unknown }[];
    };
    expect(notes.parts.map((p) => p.ratio)).toEqual([28, 44, 28]);
    expect(notes.parts[1]!.node).toEqual({ area: ['notes'] });
    expect(drawn(PRESET_TREES.mark)).toMatchObject({ current: true, splitX: 70, side: 'left' });
  });
  it('puts the preview on the other side and keeps the width of the preview', () => {
    const tree = treeOf({ ...PRESETS.notes, previewSide: 'right' });
    expect(drawn(tree)).toMatchObject({ side: 'right', splitX: 40 });
  });
});

describe('tree validation', () => {
  const ok = { v: 1, root: row(part(60, area('current')), part(40, area('notes'))) };
  it('takes a valid tree, also after a trip through JSON', () => {
    expect(parseTree(JSON.parse(JSON.stringify(ok)))).not.toBeNull();
  });
  it('refuses what cannot be drawn', () => {
    const bad = [
      null,
      'tree',
      { root: ok.root },
      { v: 2, root: ok.root },
      { v: 1, root: row(part(60, area('current')), part(30, area('notes'))) },
      { v: 1, root: row(part(0, area('current')), part(100, area('notes'))) },
      { v: 1, root: row(part(50, area('current')), part(50, area('current'))) },
      { v: 1, root: row(part(50, area('current')), part(50, area('mixer'))) },
      { v: 1, root: row(part(50, area()), part(50, area('notes'))) },
      { v: 1, root: area('tools', 'slides') },
      { v: 1, root: { dir: 'diagonal', parts: [] } },
      { v: 1, root: row(part(100, area('notes'))) },
    ];
    for (const raw of bad) expect(parseTree(raw), JSON.stringify(raw)).toBeNull();
  });
  it('refuses a tree that is nested too deep', () => {
    let node: unknown = area('notes');
    for (let i = 0; i < 6; i++) node = row(part(50, area('tools')), part(50, node));
    expect(parseTree({ v: 1, root: node })).toBeNull();
  });
});

describe('ratios', () => {
  const values: Record<string, string> = { ...PRESETS.balanced, previewSide: 'left' };
  const get = (id: string): string => values[id] ?? '';
  it('are edited in the tree: the sibling gets the rest and nothing else changes', () => {
    const tree = withRatio(PRESET_TREES.balanced, 'current', 50);
    expect(drawn(tree)).toMatchObject({ splitX: 50, splitY: 35 });
    expect(PRESET_TREES.balanced).toEqual(treeOf({ ...PRESETS.balanced, previewSide: 'left' }));
    const next = withRatio(PRESET_TREES.balanced, 'next', 25);
    expect(drawn(next)).toMatchObject({ splitX: 65, splitY: 25 });
  });
  it('are read back through the tree, and kept as asked while the panel is hidden', () => {
    expect(splitThroughTree((id) => get(id) as never, 'x', 45)).toBe(45);
    const hidden = (id: string): string => (id === 'showCurrent' ? 'off' : get(id));
    expect(splitThroughTree(hidden as never, 'x', 45)).toBe(45);
  });
});
