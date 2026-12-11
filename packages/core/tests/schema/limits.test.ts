import { describe, expect, it } from 'vitest';
import { DEFAULTS } from '../../src/config/defaults';
import type { SlideType } from '../../src/schema/slide';
import { validateSlide } from '../../src/validate/slide';
import { VALID_SLIDES, clone } from '../fixtures/slides';

const words = (n: number): string => Array.from({ length: n }, (_, i) => `w${i}`).join(' ');
const codes = (raw: unknown): string[] => {
  const r = validateSlide(raw, 1);
  return r.ok ? [] : r.error.map((i) => i.code);
};
const W = DEFAULTS.words;
const I = DEFAULTS.items;

describe('word limits follow the design system', () => {
  it.each([
    ['title', 'title', W.title],
    ['title', 'subtitle', W.subtitle],
    ['statement', 'text', W.statement],
    ['stat', 'label', W.statLabel],
    ['quote', 'text', W.quote],
    ['closing', 'title', W.closingHeadline],
    ['qr', 'caption', W.caption],
  ])('%s.%s allows %i words and refuses one more', (type, field, max) => {
    const base = clone(VALID_SLIDES[type as SlideType]);
    expect(codes({ ...base, [field]: words(max) })).toEqual([]);
    expect(codes({ ...base, [field]: words(max + 1) })).toEqual(['E_SCHEMA_TOO_MANY_WORDS']);
  });

  it('limits card heading and body words', () => {
    const cards = (title: string, text: string) => ({
      type: 'cards',
      cards: [
        { title, text },
        { title: 'B', text: 'b' },
      ],
    });
    expect(codes(cards(words(W.cardHeading), words(W.cardBody)))).toEqual([]);
    expect(codes(cards(words(W.cardHeading + 1), 'x'))).toEqual(['E_SCHEMA_TOO_MANY_WORDS']);
    expect(codes(cards('x', words(W.cardBody + 1)))).toEqual(['E_SCHEMA_TOO_MANY_WORDS']);
  });

  it('allows four to six cards only with short bodies', () => {
    const many = (count: number, text: string) => ({
      type: 'cards',
      cards: Array.from({ length: count }, () => ({ title: 'T', text })),
    });
    for (const count of [4, 5, 6]) {
      expect(codes(many(count, words(W.cardBodyWithFour)))).toEqual([]);
      const result = validateSlide(many(count, words(W.cardBodyWithFour + 1)), 1);
      expect(result.ok ? [] : result.error.map((i) => i.code)).toEqual(
        Array(count).fill('E_SCHEMA_CARDS_FOUR_WORDS'),
      );
    }
    expect(codes(many(3, words(W.cardBodyWithFour + 1)))).toEqual([]);
    expect(codes(many(7, 'x'))).toEqual(['E_SCHEMA_TOO_MANY_ITEMS']);
    expect(codes({ type: 'cards', cards: [{ title: 'T', text: 'x' }] })).toEqual([
      'E_SCHEMA_TOO_FEW_ITEMS',
    ]);
  });

  it('limits steps, timeline, agenda, compare and table sizes', () => {
    const step = { title: 'S' };
    expect(codes({ type: 'steps', steps: Array(I.steps.max).fill(step) })).toEqual([]);
    expect(codes({ type: 'steps', steps: Array(I.steps.max + 1).fill(step) })).toEqual([
      'E_SCHEMA_TOO_MANY_ITEMS',
    ]);
    expect(codes({ type: 'steps', steps: Array(I.steps.min - 1).fill(step) })).toEqual([
      'E_SCHEMA_TOO_FEW_ITEMS',
    ]);
    expect(
      codes({ type: 'steps', steps: [{ title: words(W.stepLabel + 1) }, step, step] }),
    ).toEqual(['E_SCHEMA_TOO_MANY_WORDS']);
    const event = { label: 'L', title: 'T' };
    expect(codes({ type: 'timeline', events: Array(I.timeline.max + 1).fill(event) })).toEqual([
      'E_SCHEMA_TOO_MANY_ITEMS',
    ]);
    expect(codes({ type: 'timeline', events: Array(I.timeline.min - 1).fill(event) })).toEqual([
      'E_SCHEMA_TOO_FEW_ITEMS',
    ]);
    expect(codes({ type: 'agenda', items: Array(I.agenda.max + 1).fill('x') })).toEqual([
      'E_SCHEMA_TOO_MANY_ITEMS',
    ]);
    expect(codes({ type: 'agenda', items: Array(I.agenda.min - 1).fill('x') })).toEqual([
      'E_SCHEMA_TOO_FEW_ITEMS',
    ]);
    const side = (n: number) => ({ title: 'S', items: Array<string>(n).fill('x') });
    expect(codes({ type: 'compare', left: side(I.compareItems.max + 1), right: side(1) })).toEqual([
      'E_SCHEMA_TOO_MANY_ITEMS',
    ]);
    const row = (n: number): string[] => Array<string>(n).fill('c');
    expect(
      codes({
        type: 'table',
        columns: row(I.tableColumns.max + 1),
        rows: [row(I.tableColumns.max + 1)],
      }),
    ).toContain('E_SCHEMA_TOO_MANY_ITEMS');
    expect(
      codes({ type: 'table', columns: row(2), rows: Array(I.tableRows.max + 1).fill(row(2)) }),
    ).toEqual(['E_SCHEMA_TOO_MANY_ITEMS']);
    expect(
      codes({ type: 'table', columns: row(2), rows: [[words(W.tableCell + 1), 'x']] }),
    ).toEqual(['E_SCHEMA_TOO_MANY_WORDS']);
  });

  it('limits code lines, line length and stat value', () => {
    const code = (text: string) => ({ type: 'code', language: 'ts', code: text });
    expect(codes(code(Array(DEFAULTS.text.codeLines).fill('x').join('\n')))).toEqual([]);
    expect(
      codes(
        code(
          Array(DEFAULTS.text.codeLines + 1)
            .fill('x')
            .join('\n'),
        ),
      ),
    ).toEqual(['E_SCHEMA_CODE_TOO_MANY_LINES']);
    expect(codes(code('x'.repeat(DEFAULTS.text.codeLineLength + 1)))).toEqual([
      'E_SCHEMA_CODE_LINE_TOO_LONG',
    ]);
    expect(codes({ type: 'stat', value: '1234567', label: 'x' })).toEqual([
      'E_SCHEMA_TEXT_TOO_LONG',
    ]);
  });

  it('limits images and links and marks', () => {
    const img = { src: 'a.png', alt: 'x' };
    expect(codes({ type: 'image', images: Array(I.images.max + 1).fill(img) })).toEqual([
      'E_SCHEMA_TOO_MANY_ITEMS',
    ]);
    expect(codes({ type: 'image', images: [] })).toEqual(['E_SCHEMA_TOO_FEW_ITEMS']);
    expect(
      codes({ type: 'links', links: Array(I.links.max + 1).fill({ label: 'a', url: 'a.md' }) }),
    ).toEqual(['E_SCHEMA_TOO_MANY_ITEMS']);
    const mark = { x: 0, y: 0, w: 0.1, h: 0.1 };
    expect(
      codes({ ...VALID_SLIDES.title, marks: Array(DEFAULTS.slide.maxMarks + 1).fill(mark) }),
    ).toEqual(['E_SCHEMA_TOO_MANY_ITEMS']);
  });

  it('limits characters as a backstop', () => {
    expect(codes({ type: 'title', title: 'x'.repeat(DEFAULTS.text.title + 1) })).toEqual([
      'E_SCHEMA_TEXT_TOO_LONG',
    ]);
    expect(
      codes({ ...VALID_SLIDES.title, notes: 'x'.repeat(DEFAULTS.slide.maxNotesLength + 1) }),
    ).toEqual(['E_SCHEMA_TEXT_TOO_LONG']);
    expect(codes({ type: 'title', title: '' })).toEqual(['E_SCHEMA_TEXT_TOO_SHORT']);
  });
});
