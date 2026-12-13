import { describe, expect, it } from 'vitest';
import { validateSlide } from '../../src/validate/slide';
import { checkDeckInput, validateDeck } from '../../src/validate/deck';
import { minimalDeck } from '../fixtures/slides';

const corner = {
  type: 'table',
  columns: ['', 'VM', 'Docker', 'Kubernetes'],
  rows: [['Start time', 'Minutes', 'Seconds', 'Seconds']],
};

const codes = (raw: unknown): string[] => {
  const result = validateSlide(raw, 1);
  return result.ok ? [] : result.error.map((i) => i.code);
};

describe('an empty table header cell', () => {
  it('is accepted as the top-left corner', () => {
    expect(codes(corner)).toEqual([]);
  });

  it('stays refused in a body row', () => {
    expect(codes({ ...corner, rows: [['', 'a', 'b', 'c']] })).toEqual(['E_SCHEMA_TEXT_TOO_SHORT']);
  });

  it('keeps the other header limits', () => {
    expect(codes({ ...corner, columns: ['', 'x'.repeat(500), 'b', 'c'] })).toEqual([
      'E_SCHEMA_TEXT_TOO_LONG',
    ]);
  });

  it('does not raise the empty-text warning, a blank-looking cell still does', () => {
    const input = checkDeckInput(minimalDeck());
    if (!input.ok) throw new Error('fixture');
    const deck = input.value.deck;
    const slide = (columns: string[]) =>
      ({ id: deck.slides[0]?.id, notes: 'Notes', ...corner, columns }) as never;
    deck.slides[0] = slide(corner.columns);
    const empty = (d: typeof deck): unknown[] =>
      validateDeck(d).warnings.filter((w) => w.code === 'E_LINT_EMPTY_TEXT');
    expect(empty(deck)).toEqual([]);
    deck.slides[0] = slide(['** **', 'VM', 'Docker', 'Kubernetes']);
    expect(empty(deck)).toHaveLength(1);
  });
});
