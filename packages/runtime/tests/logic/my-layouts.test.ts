import { describe, expect, it } from 'vitest';
import { movePanel } from '../../src/logic/dock';
import { PRESET_TREES, panelsOf } from '../../src/logic/layout-tree';
import {
  NO_LAYOUTS,
  addLayout,
  importLayouts,
  readLayouts,
  removeLayout,
  renameLayout,
  setDefaultLayout,
  writeLayouts,
} from '../../src/logic/my-layouts';

const tree = PRESET_TREES.mark;

describe('my layouts', () => {
  it('saves under a free name, renames, sets a default and deletes', () => {
    let l = addLayout(NO_LAYOUTS, 'a', 'Lectern', tree);
    l = addLayout(l, 'b', 'Lectern', tree);
    expect(l.items.map((i) => i.name)).toEqual(['Lectern', 'Lectern 2']);
    l = renameLayout(l, 'b', '  Big room ');
    expect(l.items[1]!.name).toBe('Big room');
    expect(renameLayout(l, 'b', '   ')).toBe(l);
    l = setDefaultLayout(l, 'b');
    expect(l.default).toBe('b');
    expect(setDefaultLayout(l, 'zzz').default).toBeNull();
    l = removeLayout(l, 'b');
    expect(l).toEqual({ items: [l.items[0]], default: null });
  });
  it('stores with the version and reads back, leaving out broken entries only', () => {
    const l = setDefaultLayout(addLayout(NO_LAYOUTS, 'a', 'One', tree), 'a');
    const raw = writeLayouts(l);
    expect(JSON.parse(raw)).toMatchObject({ v: 1, default: 'a' });
    expect(readLayouts(raw)).toEqual(l);
    const broken = JSON.stringify({
      v: 1,
      items: [...l.items, { id: 'x', name: 'Bad', tree: { v: 1, root: {} } }],
    });
    expect(readLayouts(broken).items.map((i) => i.name)).toEqual(['One']);
    expect(readLayouts('{"v":2,"items":[]}')).toEqual(NO_LAYOUTS);
    expect(readLayouts('nonsense')).toEqual(NO_LAYOUTS);
  });
  it('imports the layouts of a file next to the ones there are', () => {
    const mine = addLayout(NO_LAYOUTS, 'a', 'One', tree);
    let n = 0;
    const { list, added } = importLayouts(mine, writeLayouts(mine), () => `n${n++}`);
    expect(added).toBe(1);
    expect(list.items.map((i) => i.name)).toEqual(['One', 'One 2']);
    expect(importLayouts(mine, '[]', () => 'z').added).toBe(0);
  });
});

describe('a drop on a tab bar', () => {
  it('puts the panel there as a tab of its own, in the order of the drop', () => {
    const t = movePanel(PRESET_TREES['notes-first'], 'tools', 'current', 'center', 1)!;
    expect(JSON.stringify(t)).toContain('{"area":["current","tools"],"tabs":true}');
    const first = movePanel(PRESET_TREES['notes-first'], 'next', 'current', 'center', 0)!;
    expect(JSON.stringify(first)).toContain('"area":["next","current","tools"],"tabs":true');
    expect(panelsOf(first.root).sort()).toEqual(panelsOf(PRESET_TREES['notes-first'].root).sort());
  });
  it('reorders the tabs of one area', () => {
    const tabs = movePanel(PRESET_TREES['notes-first'], 'next', 'current', 'center', 2)!;
    const back = movePanel(tabs, 'next', 'current', 'center', 0)!;
    expect(JSON.stringify(back)).toContain('"area":["next","current","tools"]');
  });
});
