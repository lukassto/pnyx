import { describe, expect, it } from 'vitest';
import { checkDeckInput, validateDeck } from '../../src/validate/deck';
import { minimalDeck } from '../fixtures/slides';

const base = () => {
  const r = checkDeckInput(minimalDeck());
  if (!r.ok) throw new Error('fixture');
  return r.value.deck;
};
const patch = (
  deck: ReturnType<typeof base>,
  index: number,
  extra: Record<string, unknown>,
): void => {
  deck.slides[index] = { ...deck.slides[index], ...extra } as never;
};
const warn = (deck: ReturnType<typeof base>) => validateDeck(deck).warnings.map((w) => w.code);

describe('validateDeck', () => {
  it('passes a clean deck without findings', () => {
    expect(validateDeck(base())).toEqual({ ok: true, errors: [], warnings: [] });
  });

  it('reports errors with slide number, path, code, message and fix', () => {
    const deck = base();
    const broken = { ...deck, slides: [deck.slides[0], { ...deck.slides[1], text: '<b>x</b>' }] };
    const report = validateDeck(broken as never);
    expect(report.ok).toBe(false);
    expect(report.errors[0]).toMatchObject({
      severity: 'error',
      code: 'E_SCHEMA_HTML_NOT_ALLOWED',
      slide: 2,
      path: 'text',
    });
    expect(report.errors[0]?.fix).toBeTruthy();
  });

  it('warns about missing notes', () => {
    const deck = base();
    patch(deck, 1, { notes: '' });
    const report = validateDeck(deck);
    expect(report.warnings).toEqual([
      expect.objectContaining({ code: 'E_LINT_MISSING_NOTES', slide: 2, severity: 'warning' }),
    ]);
    expect(report.ok).toBe(true);
  });

  it('refuses duplicate ids as an error with the slide number', () => {
    const deck = base();
    patch(deck, 1, { id: deck.slides[0]?.id });
    expect(validateDeck(deck).errors).toEqual([
      expect.objectContaining({ code: 'E_LINT_DUPLICATE_ID', severity: 'error', slide: 2 }),
    ]);
  });

  it('warns about empty rendered text', () => {
    const deck = base();
    patch(deck, 0, { text: '** **' });
    expect(validateDeck(deck).warnings[0]).toMatchObject({
      code: 'E_LINT_EMPTY_TEXT',
      slide: 1,
      path: 'text',
    });
  });

  it('compares the slide timings with the planned duration', () => {
    const deck = base();
    deck.meta.duration = 1;
    expect(warn(deck)).toEqual([]);
    patch(deck, 0, { timing: 30 });
    patch(deck, 1, { timing: 30 });
    expect(warn(deck)).toEqual([]);
    patch(deck, 1, { timing: 300 });
    expect(validateDeck(deck).warnings[0]).toMatchObject({
      code: 'E_LINT_TIMING_MISMATCH',
      path: 'meta.duration',
    });
    deck.meta.timing = { tolerance: 10 };
    expect(warn(deck)).toEqual([]);
  });

  it('uses the default seconds for slides without timing', () => {
    const deck = base();
    deck.meta.duration = 1;
    deck.meta.timing = { defaultSeconds: 30 };
    expect(warn(deck)).toEqual([]);
    deck.meta.timing = { defaultSeconds: 60 };
    expect(warn(deck)).toEqual(['E_LINT_TIMING_MISMATCH']);
  });
});

describe('checkDeckInput', () => {
  it('fills ids and notes and reports all errors at once', () => {
    const ok = checkDeckInput({
      meta: { title: 'T' },
      slides: [{ type: 'section', title: 'Hello there' }],
    });
    expect(ok.ok && ok.value.deck.slides[0]).toMatchObject({ id: 'hello-there', notes: '' });
    const bad = checkDeckInput({ meta: {}, slides: [{ type: 'title' }, { type: 'x' }] });
    expect(bad.ok ? [] : bad.error.map((i) => [i.code, i.slide ?? 0])).toEqual([
      ['E_SCHEMA_REQUIRED', 0],
      ['E_SCHEMA_REQUIRED', 1],
      ['E_SCHEMA_UNKNOWN_SLIDE_TYPE', 2],
    ]);
  });

  it('handles non-object input, missing slides and too many slides', () => {
    const codes = (x: unknown) => {
      const r = checkDeckInput(x);
      return r.ok ? [] : r.error.map((i) => i.code);
    };
    expect(codes(null)).toEqual(['E_SCHEMA_TYPE_MISMATCH']);
    expect(codes({ meta: { title: 'T' } })).toEqual(['E_SCHEMA_REQUIRED']);
    expect(codes({ meta: { title: 'T' }, slides: [] })).toEqual(['E_SCHEMA_NO_SLIDES']);
    expect(
      codes({ meta: { title: 'T' }, slides: Array(61).fill({ type: 'section', title: 'x' }) }),
    ).toEqual(['E_SCHEMA_TOO_MANY_SLIDES']);
    expect(
      codes({ meta: { title: 'T', extra: 1 }, slides: [{ type: 'section', title: 'x' }] }),
    ).toEqual(['E_SCHEMA_UNKNOWN_FIELD']);
  });
});

describe('placeholder text', () => {
  const placeholderWarnings = (extra: Record<string, unknown>, index = 1) => {
    const deck = base();
    patch(deck, index, extra);
    return validateDeck(deck).warnings.filter((w) => w.code === 'E_LINT_PLACEHOLDER_TEXT');
  };

  it('warns about a template phrase in display text with slide and field', () => {
    expect(placeholderWarnings({ text: 'The one thing to remember goes here.' })).toEqual([
      expect.objectContaining({ severity: 'warning', slide: 2, path: 'text' }),
    ]);
  });

  it('finds a name that was never filled in, and a phrase in the notes', () => {
    expect(placeholderWarnings({ text: 'Your name' }, 0)).toHaveLength(1);
    expect(placeholderWarnings({ notes: 'TODO write this' })).toHaveLength(1);
  });

  it('does not flag words that only contain a phrase', () => {
    expect(placeholderWarnings({ text: 'Your names matter, and so do todos.' })).toEqual([]);
  });
});
