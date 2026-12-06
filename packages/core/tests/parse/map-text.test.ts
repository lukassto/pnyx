import { describe, expect, it } from 'vitest';
import { closest } from '../../src/issues/suggest';
import { mapStrings } from '../../src/parse/map-text';

describe('mapStrings', () => {
  it('maps string values in nested data and leaves keys and other types alone', () => {
    const input = { a: 'x', b: ['y', { c: 'z' }], n: 1, t: true, nil: null };
    expect(mapStrings(input, (s) => s.toUpperCase())).toEqual({
      a: 'X',
      b: ['Y', { c: 'Z' }],
      n: 1,
      t: true,
      nil: null,
    });
    expect(input.a).toBe('x');
  });
});

describe('closest', () => {
  it('suggests near misses and nothing for far ones', () => {
    expect(closest('subtilte', ['title', 'subtitle', 'kicker'])).toBe('subtitle');
    expect(closest('noets', ['notes', 'timing'])).toBe('notes');
    expect(closest('completely-different', ['title', 'kicker'])).toBeUndefined();
  });
});
