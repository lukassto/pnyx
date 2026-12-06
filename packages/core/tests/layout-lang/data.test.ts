import { describe, expect, it } from 'vitest';
import { checkLayoutData } from '../../src/layout-lang/data';
import type { LayoutDef } from '../../src/schema/layout-def';

const def: LayoutDef = {
  name: 'demo',
  fields: {
    head: { type: 'text', required: true, max: 10 },
    note: { type: 'markdown' },
    tags: { type: 'list', maxItems: 2 },
    rows: { type: 'items', fields: ['a'], maxItems: 2 },
  },
};

describe('checkLayoutData', () => {
  it('accepts data that matches the declaration', () => {
    expect(checkLayoutData(def, { head: 'Hello', tags: ['a'], rows: [{ a: 'x' }] })).toEqual([]);
  });
  it('names unknown and missing required fields', () => {
    expect(checkLayoutData(def, { extra: 'x' })).toEqual([
      '"extra" is not a field of this layout',
      '"head" is required',
    ]);
  });
  it('does not require an optional field', () => {
    expect(checkLayoutData(def, { head: 'ok' })).toEqual([]);
  });
  it('checks text length with the declared and the default limit', () => {
    expect(checkLayoutData(def, { head: 'x'.repeat(11) })).toEqual([
      '"head" is 11 characters, the limit is 10',
    ]);
    expect(checkLayoutData(def, { head: 'a', note: 'x'.repeat(401) })).toEqual([
      '"note" is 401 characters, the limit is 400',
    ]);
  });
  it('checks the type of text, list and items values', () => {
    expect(checkLayoutData(def, { head: 5 })).toEqual(['"head" must be text']);
    expect(checkLayoutData(def, { head: 'a', tags: 'x' })).toEqual(['"tags" must be a list']);
    expect(checkLayoutData(def, { head: 'a', tags: [1] })).toEqual([
      '"tags" must be a list of text',
    ]);
    expect(checkLayoutData(def, { head: 'a', rows: ['x'] })).toEqual([
      '"rows" must be a list of records',
    ]);
    expect(checkLayoutData(def, { head: 'a', rows: [null] })).toEqual([
      '"rows" must be a list of records',
    ]);
  });
  it('checks the item limit with the declared and the default value', () => {
    expect(checkLayoutData(def, { head: 'a', tags: ['a', 'b', 'c'] })).toEqual([
      '"tags" has 3 items, the limit is 2',
    ]);
    const open: LayoutDef = { name: 'open', fields: { all: { type: 'list' } } };
    expect(checkLayoutData(open, { all: Array.from({ length: 13 }, () => 'x') })).toEqual([
      '"all" has 13 items, the limit is 12',
    ]);
  });
});
