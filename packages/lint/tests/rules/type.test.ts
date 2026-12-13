import { describe, expect, it } from 'vitest';
import { fontFamilies, fontSizes } from '../../src/rules/fonts';
import { centredBody, cyrillic, emoji, minFont, orphan, titleWraps } from '../../src/rules/type';
import { deck, text } from '../fixtures/measure';

const one = (...texts: ReturnType<typeof text>[]) => deck([{ texts }]);

describe('min-font-size', () => {
  it('errors below 22 px and warns for body text below 32 px', () => {
    expect(minFont.check(one(text({ fontSize: 20, role: 'caption' })))[0]).toMatchObject({
      measured: 20,
      limit: 22,
    });
    expect(minFont.check(one(text({ fontSize: 28, words: 8 })))[0]).toMatchObject({
      severity: 'warning',
      limit: 32,
    });
  });
  it('does not hold code to the body size, but still to 22 px', () => {
    expect(minFont.check(one(text({ fontSize: 25.8, words: 9, code: true })))).toEqual([]);
    expect(minFont.check(one(text({ fontSize: 20, code: true })))).toHaveLength(1);
  });
  it('accepts captions of 26 px, body of 38 px and small footers', () => {
    expect(
      minFont.check(
        one(
          text({ fontSize: 26, role: 'caption' }),
          text(),
          text({ role: 'footer', fontSize: 20 }),
        ),
      ),
    ).toEqual([]);
  });
});

describe('orphan', () => {
  it('flags a single word on the last line of a wrapped block', () => {
    expect(orphan.check(one(text({ lines: 3, lastLineWords: 1 })))).toHaveLength(1);
  });
  it('accepts two words, single lines and a one word block', () => {
    expect(
      orphan.check(one(text({ lines: 3, lastLineWords: 2 }), text({ lines: 1, lastLineWords: 1 }))),
    ).toEqual([]);
  });
  it('ignores code, which wraps by characters', () => {
    expect(orphan.check(one(text({ lines: 3, lastLineWords: 1, code: true })))).toEqual([]);
  });
});

describe('title-wraps', () => {
  it('flags four lines', () => {
    expect(titleWraps.check(one(text({ role: 'title', lines: 4 })))[0]).toMatchObject({
      measured: 4,
      limit: 3,
    });
  });
  it('accepts three lines', () => {
    expect(titleWraps.check(one(text({ role: 'title', lines: 3 })))).toEqual([]);
    expect(titleWraps.check(one(text()))).toEqual([]);
  });
});

describe('font-families and font-sizes', () => {
  it('flags three families but not a monospace font', () => {
    const three = one(
      text({ family: 'A, serif' }),
      text({ family: 'B, sans-serif' }),
      text({ family: '"C", sans-serif' }),
    );
    expect(fontFamilies.check(three)).toHaveLength(1);
    const mono = one(
      text({ family: 'A, serif' }),
      text({ family: 'B, sans-serif' }),
      text({ family: 'M, monospace' }),
    );
    expect(fontFamilies.check(mono)).toEqual([]);
  });
  it('flags four sizes and ignores the footer', () => {
    const four = one(...[76, 52, 38, 26].map((fontSize) => text({ fontSize })));
    expect(fontSizes.check(four)[0]).toMatchObject({ measured: 4, limit: 3 });
    expect(
      fontSizes.check(
        one(
          ...[76, 38, 26].map((fontSize) => text({ fontSize })),
          text({ role: 'footer', fontSize: 20 }),
        ),
      ),
    ).toEqual([]);
  });
});

describe('centred-body', () => {
  it('flags centred paragraphs on content slides only', () => {
    const t = text({ align: 'center', lines: 3 });
    expect(centredBody.check(deck([{ texts: [t] }]))).toHaveLength(1);
    expect(centredBody.check(deck([{ type: 'statement', texts: [t] }]))).toEqual([]);
    expect(centredBody.check(deck([{ texts: [text({ align: 'center', lines: 1 })] }]))).toEqual([]);
  });
});

describe('emoji and cyrillic-glyphs', () => {
  it('flags emoji', () => {
    expect(emoji.check(one(text({ emoji: 2 })))[0]).toMatchObject({ measured: 2 });
    expect(emoji.check(one(text()))).toEqual([]);
  });
  it('flags Cyrillic text that is drawn as missing glyphs', () => {
    expect(cyrillic.check(one(text({ cyrillic: true, glyphsOk: false })))).toHaveLength(1);
    expect(cyrillic.check(one(text({ cyrillic: true, glyphsOk: true })))).toEqual([]);
  });
});

describe('how text is judged', () => {
  it('leaves short labels at 26 px alone but warns for a sentence', () => {
    expect(minFont.check(one(text({ fontSize: 26, words: 3 })))).toEqual([]);
    expect(minFont.check(one(text({ fontSize: 26, words: 9 })))).toHaveLength(1);
  });
  it('ignores decoration', () => {
    expect(minFont.check(one(text({ fontSize: 12, decor: true })))).toEqual([]);
  });
  it('counts sizes within two pixels as one size', () => {
    const sizes = [128, 38, 26, 24].map((fontSize) => text({ fontSize }));
    expect(fontSizes.check(one(...sizes))).toEqual([]);
    expect(fontSizes.check(one(...sizes, text({ fontSize: 30 })))).toHaveLength(1);
  });
});
