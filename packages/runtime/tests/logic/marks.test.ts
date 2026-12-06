import { describe, expect, it } from 'vitest';
import { isDrag, nextNumber, normalise } from '../../src/logic/marks';

describe('normalise', () => {
  it('maps a client point to 0..1 of the stage rectangle, not of the window', () => {
    // A stage scaled to 640x360 and placed at (100, 50), inside a larger letterboxed viewport.
    const stage = { left: 100, top: 50, width: 640, height: 360 };
    expect(normalise(stage, 100 + 192, 50 + 144)).toEqual([0.3, 0.4]);
    expect(normalise(stage, 0, 0)).toEqual([0, 0]);
    expect(normalise(stage, 5000, 5000)).toEqual([1, 1]);
  });
  it('gives the same point at any scale', () => {
    const small = normalise({ left: 0, top: 0, width: 320, height: 180 }, 96, 72);
    const big = normalise({ left: 10, top: 20, width: 1920, height: 1080 }, 10 + 576, 20 + 432);
    expect(small).toEqual(big);
  });
  it('survives a zero-size stage', () => {
    expect(normalise({ left: 0, top: 0, width: 0, height: 0 }, 5, 5)).toEqual([1, 1]);
  });
});

describe('numbers and drags', () => {
  it('uses the smallest free number', () => {
    expect(nextNumber([])).toBe(1);
    expect(nextNumber([{ n: 1 }, { n: 2 }, { n: 4 }])).toBe(3);
    expect(nextNumber([{ n: 2 }])).toBe(1);
  });
  it('tells a shaky click from a drag', () => {
    expect(isDrag([0.5, 0.5], [0.51, 0.5])).toBe(false);
    expect(isDrag([0.2, 0.2], [0.6, 0.6])).toBe(true);
  });
});
