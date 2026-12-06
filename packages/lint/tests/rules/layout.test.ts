import { describe, expect, it } from 'vitest';
import { cardHeight, gridOffset, gridSnap, titlePosition } from '../../src/rules/align';
import { columnBalance, density, fill } from '../../src/rules/balance';
import { box, deck, image, part, text } from '../fixtures/measure';

const title = (x: number, align = 'left') =>
  text({ role: 'title', align, box: box(x, 100, 600, 80) });

describe('title-position', () => {
  it('flags a title that moves between slides of one type', () => {
    const m = deck([{ texts: [title(96)] }, { texts: [title(104)] }]);
    expect(titlePosition.check(m)[0]).toMatchObject({ slide: 2, measured: 8, limit: 1 });
  });
  it('accepts equal x, other types, single slides and centred titles at the same centre', () => {
    expect(titlePosition.check(deck([{ texts: [title(96)] }, { texts: [title(96.5)] }]))).toEqual(
      [],
    );
    expect(
      titlePosition.check(deck([{ texts: [title(96)] }, { type: 'steps', texts: [title(300)] }])),
    ).toEqual([]);
    expect(titlePosition.check(deck([{ texts: [title(96)] }]))).toEqual([]);
    expect(
      titlePosition.check(
        deck([{ texts: [title(400, 'center')] }, { texts: [title(400, 'center')] }]),
      ),
    ).toEqual([]);
  });
});

describe('grid-snap', () => {
  it('measures the distance to the grid', () => {
    expect([gridOffset(96, 8), gridOffset(100, 8), gridOffset(103, 8)]).toEqual([0, 4, 1]);
  });
  it('flags a row that starts off the grid and an off-grid image', () => {
    expect(
      gridSnap.check(
        deck([
          { cards: [part('c1', box(100, 300, 400, 300)), part('c2', box(520, 300, 400, 300))] },
        ]),
      ),
    ).toHaveLength(1);
    expect(
      gridSnap.check(deck([{ images: [image({ box: box(104, 200, 500, 300) })] }])),
    ).toHaveLength(0);
    expect(
      gridSnap.check(deck([{ images: [image({ box: box(101, 200, 500, 300) })] }])),
    ).toHaveLength(1);
  });
  it('accepts rows that start on the grid even when later items do not', () => {
    expect(
      gridSnap.check(
        deck([
          { cards: [part('c1', box(96, 300, 400, 300)), part('c2', box(523, 300, 400, 300))] },
        ]),
      ),
    ).toEqual([]);
  });
});

describe('grid-snap for pictures in columns', () => {
  it('judges the row start of a column, not the picture inside the second one', () => {
    const cols = [part('a', box(96, 300, 840, 500)), part('b', box(960, 300, 840, 500))];
    const inSecond = image({ box: box(996, 324, 700, 400) });
    expect(gridSnap.check(deck([{ columns: cols, images: [inSecond] }]))).toEqual([]);
    expect(gridSnap.check(deck([{ images: [inSecond] }]))).toHaveLength(1);
  });
});

describe('card-height', () => {
  it('flags cards of one row with different heights', () => {
    const m = deck([
      { cards: [part('a', box(96, 300, 400, 300)), part('b', box(520, 300, 400, 340))] },
    ]);
    expect(cardHeight.check(m)[0]).toMatchObject({ measured: 40 });
  });
  it('accepts equal heights and cards in different rows', () => {
    expect(
      cardHeight.check(
        deck([{ cards: [part('a', box(96, 300, 400, 300)), part('b', box(520, 300, 400, 300))] }]),
      ),
    ).toEqual([]);
    expect(
      cardHeight.check(
        deck([{ cards: [part('a', box(96, 300, 400, 300)), part('b', box(96, 700, 400, 100))] }]),
      ),
    ).toEqual([]);
  });
});

describe('density, fill and column-balance', () => {
  it('flags text over 35 percent of the stage', () => {
    expect(density.check(deck([{ texts: [text({ area: 800_000 })] }]))[0]).toMatchObject({
      limit: 35,
    });
    expect(density.check(deck([{ texts: [text({ area: 700_000 })] }]))).toEqual([]);
  });
  it('flags content that fills less than 65 percent of the height, except on sparse types', () => {
    const small = { texts: [text({ box: box(96, 300, 800, 100) })] };
    expect(fill.check(deck([small]))[0]).toMatchObject({ limit: 65 });
    expect(fill.check(deck([{ ...small, type: 'statement' }]))).toEqual([]);
    expect(fill.check(deck([{ texts: [text({ box: box(96, 80, 800, 900) })] }]))).toEqual([]);
    expect(fill.check(deck([{ texts: [] }]))).toEqual([]);
  });
  it('counts the marks of a chart or diagram as content for fill', () => {
    const tiny = { texts: [text({ box: box(96, 80, 300, 60) })], type: 'chart' };
    expect(fill.check(deck([tiny]))).toHaveLength(1);
    const drawn = { ...tiny, graphics: [part('#s-a svg', box(96, 200, 1700, 700))] };
    expect(fill.check(deck([drawn]))).toEqual([]);
  });
  it('flags columns of unequal height', () => {
    const cols = [part('a', box(96, 300, 800, 600)), part('b', box(960, 300, 800, 300))];
    expect(columnBalance.check(deck([{ columns: cols }]))[0]).toMatchObject({ measured: 50 });
    expect(
      columnBalance.check(deck([{ columns: [cols[0]!, part('b', box(960, 300, 800, 500))] }])),
    ).toEqual([]);
    expect(columnBalance.check(deck([{ columns: [cols[0]!] }]))).toEqual([]);
  });
});
