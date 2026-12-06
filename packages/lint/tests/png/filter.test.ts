import { describe, expect, it } from 'vitest';
import { predict, unfilter } from '../../src/png/filter';

describe('predict', () => {
  it.each([
    [0, 0],
    [1, 10],
    [2, 20],
    [3, 15],
    [4, 10],
  ])('filter %i predicts %i from left 10, up 20, upper-left 20', (filter, expected) => {
    expect(predict(filter, 10, 20, 20)).toBe(expected);
  });

  it('treats an unknown filter as none', () => {
    expect(predict(9, 10, 20, 30)).toBe(0);
  });
});

describe('unfilter', () => {
  it('adds the left neighbour for the sub filter and keeps the first byte', () => {
    const raw = Uint8Array.from([1, 5, 1, 1, 1]);
    expect([...unfilter(raw, 4, 1, 1)]).toEqual([5, 6, 7, 8]);
  });

  it('adds the row above for the up filter', () => {
    const raw = Uint8Array.from([0, 3, 4, 2, 1, 1]);
    expect([...unfilter(raw, 2, 2, 1)]).toEqual([3, 4, 4, 5]);
  });
});
