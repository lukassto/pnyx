import { describe, expect, it } from 'vitest';
import { overflow, overlap, safeArea } from '../../src/rules/frame';
import { box, deck, image, part, text } from '../fixtures/measure';

describe('overflow', () => {
  it('flags content taller or wider than the frame', () => {
    expect(overflow.check(deck([{ scrollHeight: 1272 }]))[0]).toMatchObject({
      slide: 1,
      measured: 192,
    });
    expect(overflow.check(deck([{ scrollWidth: 2000 }]))).toHaveLength(1);
  });
  it('accepts a frame that fits, with one pixel of rounding', () => {
    expect(overflow.check(deck([{}, { scrollHeight: 1081 }]))).toEqual([]);
  });
});

describe('safe-area for drawings', () => {
  it('flags a chart or diagram that reaches into the margin', () => {
    const into = deck([{ graphics: [part('#s-a svg', box(20, 200, 1700, 600))] }]);
    expect(safeArea.check(into)[0]).toMatchObject({ measured: 76 });
    expect(
      safeArea.check(deck([{ graphics: [part('#s-a svg', box(96, 200, 1700, 600))] }])),
    ).toEqual([]);
  });
});

describe('safe-area', () => {
  it('flags text and images in the margin', () => {
    const m = deck([{ texts: [text({ box: box(40, 300, 500, 50) })] }]);
    expect(safeArea.check(m)[0]).toMatchObject({ measured: 56 });
    expect(safeArea.check(deck([{ texts: [text({ box: box(96, 1040, 500, 50) })] }]))).toHaveLength(
      1,
    );
    expect(
      safeArea.check(deck([{ texts: [text({ box: box(1500, 300, 500, 50) })] }])),
    ).toHaveLength(1);
    expect(
      safeArea.check(deck([{ images: [image({ box: box(0, 300, 500, 300) })] }])),
    ).toHaveLength(1);
  });
  it('accepts text inside, the footer and full bleed images', () => {
    const m = deck([
      {
        texts: [
          text({ box: box(96, 80, 1728, 920) }),
          text({ role: 'footer', box: box(96, 1040, 500, 20) }),
        ],
        images: [image({ box: box(0, 0, 1920, 1080) })],
      },
    ]);
    expect(safeArea.check(m)).toEqual([]);
  });
});

describe('overlap', () => {
  it('flags two text blocks that cover each other', () => {
    const m = deck([
      {
        texts: [
          text({ sel: 'a', box: box(96, 300, 800, 60) }),
          text({ sel: 'b', box: box(100, 320, 800, 60) }),
        ],
      },
    ]);
    expect(overlap.check(m)).toHaveLength(1);
  });
  it('accepts neighbours, a sliver of overlap and footers', () => {
    const m = deck([
      {
        texts: [
          text({ sel: 'a', box: box(96, 300, 800, 60) }),
          text({ sel: 'b', box: box(96, 359, 800, 60) }),
          text({ sel: 'd', role: 'footer', box: box(96, 300, 800, 60) }),
        ],
      },
    ]);
    expect(overlap.check(m)).toEqual([]);
  });
});

describe('glyph boxes', () => {
  it('lets a heading sit on the safe area edge even though its range rectangle reaches above', () => {
    const heading = text({ role: 'title', fontSize: 52, box: box(96, 74, 800, 123) });
    expect(safeArea.check(deck([{ texts: [heading] }]))).toEqual([]);
  });
  it('ignores decoration and the line spacing of big type', () => {
    const decor = text({ sel: 'q', decor: true, box: box(96, 300, 400, 300) });
    const big = text({ sel: 'b', fontSize: 248, box: box(96, 290, 800, 330) });
    expect(
      overlap.check(deck([{ texts: [decor, text({ sel: 'a', box: box(96, 400, 800, 60) })] }])),
    ).toEqual([]);
    expect(
      overlap.check(
        deck([{ texts: [text({ sel: 'k', fontSize: 26, box: box(96, 262, 300, 40) }), big] }]),
      ),
    ).toEqual([]);
  });
});
