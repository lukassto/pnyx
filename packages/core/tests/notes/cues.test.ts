import { describe, expect, it } from 'vitest';
import { parseNotes, spokenWordCount } from '../../src/notes/cues';
import { parseDeck } from '../../src/parse/parse-deck';
import { serializeDeck } from '../../src/parse/serialize';
import { validateDeck } from '../../src/validate/deck';

const NOTES = [
  'Open with the problem.',
  '[do] Switch to the demo.',
  'Explain what you see.',
  '[ask] Who has tried this?',
  '[point 2] Show the second item.',
  '[pause 5s]',
  '[time 2m] Halfway',
].join('\n');

const deckWith = (notes: string): string =>
  `---\ntitle: T\n---\n\n::: agenda\nitems:\n  - One\n  - Two\n  - Three\n:::\nNotes:\n${notes}\n`;

describe('parseNotes', () => {
  it('splits notes into text and cues in reading order', () => {
    const { segments, problems } = parseNotes(NOTES);
    expect(problems).toEqual([]);
    expect(segments.map((s) => (s.kind === 'text' ? 'text' : s.cue))).toEqual([
      'text',
      'do',
      'text',
      'ask',
      'point',
      'pause',
      'time',
    ]);
    expect(segments[4]).toEqual({
      kind: 'cue',
      cue: 'point',
      arg: '2',
      text: 'Show the second item.',
    });
    expect(segments[5]).toMatchObject({ cue: 'pause', arg: '5s', text: '' });
  });

  it('gives notes without cues as one unchanged text segment', () => {
    const plain = 'One.\n\nTwo with [a link](https://example.org).\n[x] not a cue? it is unknown';
    expect(parseNotes(plain).segments[0]).toEqual({ kind: 'text', text: plain });
  });

  it('keeps unknown words, bad arguments and links as plain text', () => {
    const { segments, problems } = parseNotes(
      '[Note] hi\n[point] x\n[point 0] x\n[time] x\n[docs](https://example.org)\n[do 3] x',
    );
    expect(segments).toHaveLength(1);
    expect(problems.map((p) => p.reason)).toEqual([
      'unknown',
      'argument',
      'argument',
      'argument',
      'argument',
    ]);
  });

  it('flags a cue without text but allows pause and time alone', () => {
    expect(parseNotes('[do]').problems).toEqual([{ line: 1, reason: 'empty', word: 'do' }]);
    expect(parseNotes('[pause]\n[time 90s]').problems).toEqual([]);
  });

  it('does not count cue lines as spoken words', () => {
    expect(spokenWordCount(NOTES)).toBe(8);
    expect(spokenWordCount('one two three')).toBe(3);
  });
});

describe('cues in deck.md', () => {
  it('round trips exactly through parse and serialize', () => {
    const first = parseDeck(deckWith(NOTES));
    if (!first.ok) throw new Error(JSON.stringify(first.error));
    const text = serializeDeck(first.value.deck);
    const second = parseDeck(text);
    if (!second.ok) throw new Error('second');
    expect(second.value.deck.slides[0]?.notes).toBe(NOTES);
    expect(serializeDeck(second.value.deck)).toBe(text);
  });

  it('warns about unknown, empty, too many and out of range cues', () => {
    const many = Array.from({ length: 13 }, () => '[do] x').join('\n');
    const parsed = parseDeck(deckWith(`[Note] a\n[do]\n[point 4] x\n${many}`));
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.error));
    const codes = validateDeck(parsed.value.deck).warnings.map((w) => w.code);
    expect(codes).toEqual(
      expect.arrayContaining([
        'E_LINT_NOTES_CUE_UNKNOWN',
        'E_LINT_NOTES_CUE_EMPTY',
        'E_LINT_NOTES_CUE_POINT_RANGE',
        'E_LINT_NOTES_TOO_MANY_CUES',
      ]),
    );
  });

  it('accepts a point within the items of the slide', () => {
    const parsed = parseDeck(deckWith('[point 2] Second.'));
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.error));
    expect(validateDeck(parsed.value.deck).warnings.map((w) => w.code)).toEqual([]);
  });

  it('skips the range check on html and custom slides, which have no countable items', () => {
    const html = `---\ntitle: T\ntrust: extended\n---\n\n::: html\ntitle: Raw\nhtml: "<p>Hi</p>"\n:::\nNotes:\n[point 3] Third.\n`;
    const parsed = parseDeck(html);
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.error));
    const codes = validateDeck(parsed.value.deck).warnings.map((w) => w.code);
    expect(codes).not.toContain('E_LINT_NOTES_CUE_POINT_RANGE');
  });
});
