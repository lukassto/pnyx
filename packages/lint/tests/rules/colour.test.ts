import { describe, expect, it } from 'vitest';
import { contrast, tokenColours } from '../../src/rules/colour';
import { deck, text } from '../fixtures/measure';

const one = (t: ReturnType<typeof text>) => deck([{ texts: [t] }]);

describe('contrast', () => {
  it('flags text with too little contrast against the computed background', () => {
    const bad = text({ colors: ['rgba(60, 80, 85, 1)'] });
    expect(contrast.check(one(bad))[0]).toMatchObject({ limit: 3 });
  });
  it('uses 4.5 for small text and 3 for large text', () => {
    const grey = ['rgba(130, 130, 130, 1)'];
    const base = { colors: grey, bg: 'rgba(255, 255, 255, 1)' };
    expect(contrast.check(one(text({ ...base, fontSize: 20 })))).toHaveLength(1);
    expect(contrast.check(one(text({ ...base, fontSize: 38 })))).toEqual([]);
  });
  it('judges a gradient at its worst sampled pixel', () => {
    const samples = [
      [
        [6, 22, 27],
        [6, 22, 27],
        [225, 240, 238],
      ],
    ] as const;
    expect(contrast.check(one(text({ samples })))).toHaveLength(1);
    expect(contrast.check(one(text({ samples: [[[6, 22, 27]]] })))).toEqual([]);
  });
  it('skips text without a known background and checks every colour in a block', () => {
    expect(
      contrast.check(one(text({ bg: 'rgba(0, 0, 0, 0)', colors: ['rgba(1, 1, 1, 1)'] }))),
    ).toEqual([]);
    const mixed = text({ colors: ['rgba(232, 247, 245, 1)', 'rgba(20, 40, 45, 1)'] });
    expect(contrast.check(one(mixed))).toHaveLength(1);
  });
});

describe('token-colours', () => {
  it('flags a text colour that is not a token', () => {
    const m = one(text({ colors: ['rgba(255, 0, 0, 1)'] }));
    expect(tokenColours.check(m)[0]).toMatchObject({ measured: 'rgb(255,0,0)' });
  });
  it('accepts token colours with any alpha, code blocks and decks without tokens', () => {
    expect(tokenColours.check(one(text({ colors: ['rgba(232, 247, 245, 0.5)'] })))).toEqual([]);
    expect(tokenColours.check(one(text({ colors: ['rgba(255, 0, 0, 1)'], code: true })))).toEqual(
      [],
    );
    expect(
      tokenColours.check({ ...one(text({ colors: ['rgba(255, 0, 0, 1)'] })), tokens: [] }),
    ).toEqual([]);
  });
});

describe('gradient text and decoration', () => {
  it('skips text whose fill is transparent', () => {
    const t = text({ colors: ['rgba(0, 0, 0, 0)'] });
    expect(contrast.check(one(t))).toEqual([]);
    expect(tokenColours.check(one(t))).toEqual([]);
  });
  it('judges each colour against the pixels behind its own words', () => {
    const t = text({
      colors: ['rgba(232, 247, 245, 1)', 'rgba(20, 40, 45, 1)'],
      samples: [[[6, 22, 27]], [[6, 22, 27]]],
    });
    expect(contrast.check(one(t))).toHaveLength(1);
  });
});
