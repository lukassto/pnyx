import { describe, expect, it } from 'vitest';
import { generateJsonSchemas, parsePnyxFile, serializePnyxFile } from '../../src/index';

const TREE = {
  v: 1,
  root: {
    dir: 'row',
    parts: [
      { ratio: 60, node: { area: ['current', 'tools'], tabs: true } },
      {
        ratio: 40,
        node: {
          dir: 'column',
          parts: [
            { ratio: 35, node: { area: ['next'] } },
            { ratio: 65, node: { area: ['notes', 'slides'] } },
          ],
        },
      },
    ],
  },
};
const LAYOUT = { name: 'Rehearsal', id: 'l1a2', tree: TREE, dock: 'left', tags: ['talk'] };

/** A tree nested `levels` splits deep, with the notes at the bottom. */
function deep(levels: number): unknown {
  let node: unknown = { area: ['notes'] };
  for (let i = 0; i < levels; i++)
    node = {
      dir: 'row',
      parts: [
        { ratio: 50, node },
        { ratio: 50, node: { area: [`x${i}`] } },
      ],
    };
  return node;
}

describe('presenter layout files', () => {
  it('round trips and writes the keys in order', () => {
    const { name, ...rest } = LAYOUT;
    const text = serializePnyxFile('presenter-layout', { ...rest, name });
    expect(text.ok).toBe(true);
    if (!text.ok) return;
    expect(text.value.startsWith('{\n  "pnyx": "presenter-layout",\n  "v": 1,\n  "name"')).toBe(
      true,
    );
    const back = parsePnyxFile(text.value, 'presenter-layout');
    expect(back.ok && back.value.payload).toEqual(LAYOUT);
  });
  it('refuses a panel twice, a tree without a main panel and ratios that do not add up', () => {
    const area = (ids: string[]) => ({ ...LAYOUT, tree: { v: 1, root: { area: ids } } });
    expect(serializePnyxFile('presenter-layout', area(['notes', 'notes'])).ok).toBe(false);
    expect(serializePnyxFile('presenter-layout', area(['slides', 'tools'])).ok).toBe(false);
    expect(serializePnyxFile('presenter-layout', area(['shell'])).ok).toBe(false);
    const sum = {
      ...LAYOUT,
      tree: {
        v: 1,
        root: {
          dir: 'row',
          parts: [
            { ratio: 30, node: { area: ['notes'] } },
            { ratio: 30, node: { area: ['next'] } },
          ],
        },
      },
    };
    expect(serializePnyxFile('presenter-layout', sum).ok).toBe(false);
  });
  it('refuses unknown keys, an empty name and a path-like id', () => {
    expect(serializePnyxFile('presenter-layout', { ...LAYOUT, extra: 1 }).ok).toBe(false);
    expect(serializePnyxFile('presenter-layout', { ...LAYOUT, name: '  ' }).ok).toBe(false);
    expect(serializePnyxFile('presenter-layout', { ...LAYOUT, id: '../x' }).ok).toBe(false);
  });
  it('bounds the depth of the tree', () => {
    const panels = (root: unknown) => ({ ...LAYOUT, tree: { v: 1, root } });
    // Unknown panel ids would fail too, so only the depth counts with known ones.
    const known = (levels: number): unknown => {
      let node: unknown = { area: ['notes'] };
      const ids = ['current', 'next', 'slides', 'tools', 'timer'];
      for (let i = 0; i < levels; i++)
        node = {
          dir: 'row',
          parts: [
            { ratio: 50, node },
            { ratio: 50, node: { area: [ids[i]] } },
          ],
        };
      return node;
    };
    expect(serializePnyxFile('presenter-layout', panels(known(4))).ok).toBe(true);
    expect(serializePnyxFile('presenter-layout', panels(known(5))).ok).toBe(false);
    expect(serializePnyxFile('presenter-layout', panels(deep(2))).ok).toBe(false);
  });
  it('has a JSON Schema with the header', () => {
    const doc = generateJsonSchemas()['presenter-layout'];
    expect(doc.title).toBe('pnyx presenter layout file');
    expect((doc.properties as Record<string, unknown>).pnyx).toEqual({
      type: 'string',
      const: 'presenter-layout',
    });
  });
});
