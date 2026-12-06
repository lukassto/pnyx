import { describe, expect, it } from 'vitest';
import { parseDeck, parseDeckPartial } from '../../src/parse/parse-deck';
import { checkDeckInput as validateDeckInput } from '../../src/validate/deck';

const head = '---\ntitle: T\n---\n\n';
const block = (type: string, body: string): string => `::: ${type}\n${body}\n:::\n`;

/** A deck with a schema error, a trust error and a duplicate id, all at once. */
const broken = [
  head + block('section', 'id: a\ntitle: One\ncolour: red'),
  block('html', 'id: b\nhtml: "<p>x</p>"'),
  block('section', 'id: z\ntitle: Three'),
  block('section', 'id: z\ntitle: Four'),
].join('\n---\n\n');

describe('validation reports independent kinds of errors in one pass', () => {
  it('finds the schema error, the trust error and the duplicate id together', () => {
    const result = parseDeck(broken);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.map((i) => `${i.code}@${i.slide}`).sort()).toEqual([
      'E_LINT_DUPLICATE_ID@4',
      'E_SCHEMA_UNKNOWN_FIELD@1',
      'E_TRUST_REQUIRED@2',
    ]);
  });

  it('keeps the slides that parsed with their source numbers', () => {
    const partial = parseDeckPartial(broken);
    expect(partial.slides.map((s) => s.number)).toEqual([2, 3, 4]);
    expect(partial.meta?.title).toBe('T');
  });

  it('does the same for decks given as JSON', () => {
    const section = (id: string, extra: object = {}) => ({
      type: 'section',
      id,
      title: 'S',
      ...extra,
    });
    const result = validateDeckInput({
      meta: { title: 'T' },
      slides: [
        section('a', { colour: 'red' }),
        { type: 'html', id: 'h', html: '<p>x</p>' },
        section('z'),
        section('z'),
      ],
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.map((i) => i.code).sort()).toEqual([
      'E_LINT_DUPLICATE_ID',
      'E_SCHEMA_UNKNOWN_FIELD',
      'E_TRUST_REQUIRED',
    ]);
  });
});
