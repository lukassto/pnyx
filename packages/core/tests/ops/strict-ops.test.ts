import { describe, expect, it } from 'vitest';
import { applyOperations } from '../../src/ops/apply';
import { SMALL_DECK } from '../fixtures/decks';
import { parseDeck } from '../../src/parse/parse-deck';

const deck = () => {
  const parsed = parseDeck(SMALL_DECK);
  if (!parsed.ok) throw new Error('fixture');
  return parsed.value.deck;
};
const issues = (input: unknown) => {
  const result = applyOperations(deck(), input);
  return result.ok ? [] : result.error;
};
const unknownKey = (input: unknown) =>
  issues(input).find((i) => i.code === 'E_SCHEMA_UNKNOWN_FIELD');
const statement = { type: 'statement', text: 'Hello' };

describe('operations do not lose data', () => {
  it('refuses notes next to the slide and says where they belong', () => {
    const issue = unknownKey({ operations: [{ op: 'addSlide', slide: statement, notes: 'lost' }] });
    expect(issue).toMatchObject({ path: 'operations[0].notes' });
    expect(issue?.fix).toContain('"notes" belongs inside "slide"');
  });

  it('points a misplaced patch field to patch', () => {
    const issue = unknownKey({ operations: [{ op: 'updateSlide', target: 1, text: 'x' }] });
    expect(issue?.fix).toContain('belongs inside "patch"');
  });

  it('suggests the closest key for a typo', () => {
    const issue = unknownKey({ operations: [{ op: 'removeSlide', targt: 1 }] });
    expect(issue?.fix).toBe('Did you mean "target"?');
  });

  it('lists the operations and the slide types for unknown names', () => {
    const [op] = issues({ operations: [{ op: 'bogus' }] });
    expect(op).toMatchObject({ code: 'E_OP_UNKNOWN_OPERATION' });
    expect(op?.fix).toContain('"addSlide"');
    const [type] = issues({ operations: [{ op: 'addSlide', slide: { type: 'banner' } }] });
    expect(type?.fix).toContain('"statement"');
  });
});

describe('a slide goes before the closing slide', () => {
  it('inserts before the closing slide when no position is given', () => {
    const base = deck();
    const closing = { type: 'closing', title: 'Thanks' };
    const withClosing = applyOperations(base, { operations: [{ op: 'addSlide', slide: closing }] });
    if (!withClosing.ok) throw new Error('fixture');
    const added = applyOperations(withClosing.value.deck, {
      operations: [{ op: 'addSlide', slide: statement }],
    });
    if (!added.ok) throw new Error('add');
    expect(added.value.deck.slides.at(-1)?.type).toBe('closing');
    expect(added.value.deck.slides.at(-2)?.type).toBe('statement');
  });

  it('still appends when the last slide is not a closing slide', () => {
    const added = applyOperations(deck(), { operations: [{ op: 'addSlide', slide: statement }] });
    if (!added.ok) throw new Error('add');
    expect(added.value.deck.slides.at(-1)?.type).toBe('statement');
  });
});

describe('type mismatches say what is expected', () => {
  it('uses the right article and lists the keys with an example', () => {
    const [issue] = issues({
      operations: [{ op: 'addSlide', slide: { type: 'cards', cards: ['a', 'b'] } }],
    });
    expect(issue).toMatchObject({
      code: 'E_SCHEMA_TYPE_MISMATCH',
      message: 'The field "operations[0].slide.cards[0]" must be an object.',
    });
    expect(issue?.fix).toContain('title, text, icon?, tone?');
    expect(issue?.fix).toContain('Example: {"title":');
  });
});
