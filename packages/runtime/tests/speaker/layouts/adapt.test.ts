import { describe, expect, it } from 'vitest';
import { PRESET_TREES } from '../../../src/logic/layout-tree';
import { readLayouts, writeLayouts, addLayout, NO_LAYOUTS } from '../../../src/logic/my-layouts';
import { fromSaved, readMeta, toSaved, writeMeta } from '../../../src/speaker/layouts/adapt';
import { PRESETS } from '../../../src/speaker/logic/presets';
import { type Node, panelsIn } from '../../../src/speaker/logic/tree';

describe('the saved layout format and the tree of the speaker page', () => {
  it('reads back every built-in arrangement unchanged, through storage', () => {
    for (const [id, tree] of Object.entries(PRESETS)) {
      const saved = toSaved(tree);
      expect(saved, id).not.toBeNull();
      const raw = writeLayouts(addLayout(NO_LAYOUTS, 'a', id, saved!, writeMeta(readMeta({}))));
      const item = readLayouts(raw).items[0]!;
      expect(fromSaved(item.tree, readMeta(item.meta).speaker), id).toEqual(tree);
    }
  });

  it('keeps the marks panel in the place of the tools, as tabs', () => {
    const saved = toSaved(PRESETS['notes-first']!)!;
    expect(JSON.stringify(saved)).toContain('{"area":["notes","tools"],"tabs":true}');
  });

  it('gives layouts of the earlier page a marks panel and drops the toolbar and the timer', () => {
    const tree = fromSaved(PRESET_TREES['notes-first'], false)!;
    expect(panelsIn(tree)).toEqual(['current', 'notes', 'marks', 'next', 'slides']);
    const timer = fromSaved(
      {
        v: 1,
        root: {
          dir: 'row',
          parts: [
            { ratio: 50, node: { area: ['current', 'tools'] } },
            { ratio: 50, node: { area: ['timer'] } },
          ],
        },
      },
      false,
    );
    expect(timer).toEqual({ area: ['current'] });
  });

  it('refuses a tree the saved format cannot hold', () => {
    const deep = (d: number): Node =>
      d === 0
        ? { area: ['notes'] }
        : {
            dir: 'row',
            parts: [
              { ratio: 50, node: deep(d - 1) },
              { ratio: 50, node: { area: d === 1 ? ['current'] : ['slides'] } },
            ],
          };
    expect(toSaved(deep(6))).toBeNull();
    expect(toSaved({ area: ['marks'] })).toBeNull();
  });

  it('reads the facts of a layout with safe defaults', () => {
    expect(readMeta(undefined)).toMatchObject({ scope: 'user', dock: null, used: null, tags: [] });
    expect(
      readMeta({ scope: 'project', project: 'd1', dock: 'left', used: 5, tags: ['a', 1] }),
    ).toMatchObject({ scope: 'project', project: 'd1', dock: 'left', used: 5, tags: ['a'] });
  });
});

describe('missingPanels', () => {
  it('names the panels of a saved tree that this page cannot draw', async () => {
    const { missingPanels } = await import('../../../src/speaker/layouts/adapt');
    const { parseTree } = await import('../../../src/logic/layout-tree');
    const tree = parseTree({
      v: 1,
      root: {
        dir: 'row',
        parts: [
          { ratio: 60, node: { area: ['notes', 'tools'] } },
          { ratio: 40, node: { area: ['slides', 'timer'] } },
        ],
      },
    })!;
    expect(missingPanels(tree)).toEqual(['timer']);
  });
});
