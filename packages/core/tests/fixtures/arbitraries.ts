import fc from 'fast-check';
import { checkDeckInput } from '../../src/validate/deck';
import type { Deck } from '../../src/model/deck';

const CHARS = 'abcXYZ019 :#-*_`"\'\\{}|>!&%@,.?;/~ÄЖж語👍';
const CHARS_NO_MARKUP = 'abcXYZ019 :#-"\'{}|>!&%@,.?;/~ÄЖж語👍';

/** One line of text that passes the schema: short, no markup that the inline parser reports. */
export const line = fc.string({
  unit: fc.constantFrom(...Array.from(CHARS_NO_MARKUP)),
  minLength: 1,
  maxLength: 20,
});
const lineWithMarkup = fc.string({
  unit: fc.constantFrom(...Array.from(CHARS)),
  minLength: 1,
  maxLength: 20,
});
const anyLine = fc.oneof(line, lineWithMarkup);

export const notes = fc
  .array(fc.string({ unit: fc.constantFrom(...Array.from(CHARS)), maxLength: 30 }), {
    maxLength: 4,
  })
  .map((lines) => lines.join('\n').trim())
  .filter((text) => !text.split('\n').some((l) => l.trim() === '---'));

const slide = fc
  .oneof(
    fc.record({
      type: fc.constant('title'),
      title: anyLine,
      subtitle: fc.option(anyLine, { nil: undefined }),
    }),
    fc.record({ type: fc.constant('statement'), text: anyLine }),
    fc.record({
      type: fc.constant('quote'),
      text: fc.array(anyLine, { minLength: 1, maxLength: 2 }).map((l) => l.join('\n')),
    }),
    fc.record({
      type: fc.constant('cards'),
      cards: fc.array(fc.record({ title: anyLine, text: anyLine }), { minLength: 2, maxLength: 3 }),
    }),
    fc.record({
      type: fc.constant('code'),
      language: fc.constantFrom('ts', 'md', 'yaml'),
      code: fc
        .array(fc.string({ unit: fc.constantFrom(...Array.from(CHARS), '\t'), maxLength: 30 }), {
          minLength: 1,
          maxLength: 5,
        })
        .map((l) => l.join('\n')),
    }),
  )
  .chain((base) => fc.record({ notes }).map((n) => ({ ...base, ...n })));

type Checked = ReturnType<typeof checkDeckInput>;
const isChecked = (result: Checked): result is Extract<Checked, { ok: true }> => result.ok;

const clean = <T extends object>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

/** A normalised, valid deck. Invalid draws are filtered out. */
export const deckArb: fc.Arbitrary<Deck> = fc
  .record({
    title: line,
    slides: fc.array(slide, { minLength: 1, maxLength: 4 }),
  })
  .map(({ title, slides }) => clean({ meta: { title }, slides }))
  .map((input) => checkDeckInput(input))
  .filter(isChecked)
  .map((result) => result.value.deck);
