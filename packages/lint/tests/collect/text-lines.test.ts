import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { analyseLines, overlapArea } from '../../src/collect/text-lines';
import type { Box } from '../../src/types';

const LINE = 50;
const WORD = 80;

/** `perLine` words on each of `lines` lines, left to right then down. */
const wrapped = (perLine: readonly number[]): Box[] =>
  perLine.flatMap((count, row) =>
    Array.from({ length: count }, (_, col) => ({
      x: 96 + col * (WORD + 10),
      y: 100 + row * (LINE + 8),
      w: WORD,
      h: LINE,
    })),
  );

describe('analyseLines', () => {
  it('counts lines and the words on the last one', () => {
    const info = analyseLines(wrapped([4, 4, 1]));
    expect(info.lines).toBe(3);
    expect(info.lastLineWords).toBe(1);
  });

  it('returns nothing for no words', () => {
    expect(analyseLines([]).lines).toBe(0);
  });

  it('keeps an inline chip with a slightly different baseline on its line', () => {
    const words = [...wrapped([3]), { x: 400, y: 104, w: 60, h: 46 }];
    expect(analyseLines(words).lines).toBe(1);
  });

  it('finds the line count and last line for any wrapping', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 1, max: 8 }), { minLength: 1, maxLength: 10 }),
        (perLine) => {
          const info = analyseLines(wrapped(perLine));
          expect(info.lines).toBe(perLine.length);
          expect(info.lastLineWords).toBe(perLine.at(-1));
        },
      ),
    );
  });

  it('gives a box around all words', () => {
    const info = analyseLines(wrapped([2, 1]));
    expect(info.box).toEqual({ x: 96, y: 100, w: 2 * WORD + 10, h: 2 * LINE + 8 });
  });
});

describe('overlapArea', () => {
  it('is symmetric and zero for touching boxes', () => {
    const arbBox = fc.record({
      x: fc.integer({ min: 0, max: 500 }),
      y: fc.integer({ min: 0, max: 500 }),
      w: fc.integer({ min: 1, max: 300 }),
      h: fc.integer({ min: 1, max: 300 }),
    });
    fc.assert(
      fc.property(arbBox, arbBox, (a, b) => {
        expect(overlapArea(a, b)).toBe(overlapArea(b, a));
        expect(overlapArea(a, b)).toBeLessThanOrEqual(Math.min(a.w * a.h, b.w * b.h));
      }),
    );
    expect(overlapArea({ x: 0, y: 0, w: 10, h: 10 }, { x: 10, y: 0, w: 10, h: 10 })).toBe(0);
  });
});
