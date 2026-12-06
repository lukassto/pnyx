import { describe, expect, it } from 'vitest';
import { faded, fadeSec, nextFade } from '../../src/logic/fade';
import { smooth } from '../../src/logic/strokes';
import { pushSpot } from '../../src/logic/trail';

describe('mark fade timing', () => {
  it('reads the setting and tells when a mark is gone', () => {
    expect(fadeSec('off')).toBeNull();
    expect(fadeSec('10')).toBe(10);
    expect(faded(1000, 5999, 5)).toBe(false);
    expect(faded(1000, 6000, 5)).toBe(true);
    expect(faded(1000, 9e9, null)).toBe(false);
  });
  it('names the time to the next fade and skips marks already gone', () => {
    const seen = new Map([
      ['a', 1000],
      ['b', 3000],
    ]);
    expect(nextFade(seen, new Set(), 2000, 5)).toBe(4000);
    expect(nextFade(seen, new Set(['a']), 2000, 5)).toBe(6000);
    expect(nextFade(seen, new Set(['a', 'b']), 2000, 5)).toBeNull();
    expect(nextFade(seen, new Set(), 99_999, 5)).toBe(0);
    expect(nextFade(seen, new Set(), 2000, null)).toBeNull();
  });
});

describe('pen smoothing', () => {
  const zig = [0, 0, 0.1, 0.2, 0.2, 0, 0.3, 0.2, 0.4, 0];
  it('keeps both ends and the number of points', () => {
    const out = smooth(zig, 1);
    expect(out).toHaveLength(zig.length);
    expect(out.slice(0, 2)).toEqual([0, 0]);
    expect(out.slice(-2)).toEqual([0.4, 0]);
  });
  it('calms a zigzag and a bigger radius calms it more', () => {
    const swing = (f: number[]): number =>
      Math.max(...f.filter((_, i) => i % 2 === 1)) - Math.min(...f.filter((_, i) => i % 2 === 1));
    expect(swing(smooth(zig, 1))).toBeLessThan(swing(zig));
    expect(swing(smooth(zig, 3))).toBeLessThanOrEqual(swing(smooth(zig, 1)));
  });
  it('returns the stroke unchanged for radius 0 and for very short strokes', () => {
    expect(smooth(zig, 0)).toEqual(zig);
    expect(smooth([0.1, 0.1, 0.2, 0.2], 3)).toEqual([0.1, 0.1, 0.2, 0.2]);
    expect(smooth([], 2)).toEqual([]);
  });
  it('leaves a straight line straight', () => {
    const line = [0, 0, 0.1, 0.1, 0.2, 0.2, 0.3, 0.3, 0.4, 0.4];
    smooth(line, 3).forEach((v, i) => expect(v).toBeCloseTo(line[i]!, 10));
  });
});

describe('pointer trail', () => {
  it('keeps the newest spots first, drops tiny moves and caps the length', () => {
    let spots = pushSpot([], [0.1, 0.1], 3);
    spots = pushSpot(spots, [0.1001, 0.1], 3);
    expect(spots).toHaveLength(1);
    for (const x of [0.2, 0.3, 0.4, 0.5]) spots = pushSpot(spots, [x, 0.1], 3);
    expect(spots).toEqual([
      [0.5, 0.1],
      [0.4, 0.1],
      [0.3, 0.1],
    ]);
    expect(pushSpot(spots, [0.9, 0.9], 0)).toEqual([]);
  });
});
