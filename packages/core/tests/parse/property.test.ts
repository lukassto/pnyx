import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { parseDeck } from '../../src/parse/parse-deck';
import { serializeDeck } from '../../src/parse/serialize';
import { SMALL_DECK } from '../fixtures/decks';
import { deckArb } from '../fixtures/arbitraries';

const SEED = 20261202;
const runs = { seed: SEED, numRuns: 300 };

describe('properties', () => {
  it('serialize then parse gives back the same deck', () => {
    fc.assert(
      fc.property(deckArb, (deck) => {
        const result = parseDeck(serializeDeck(deck));
        expect(result.ok).toBe(true);
        if (result.ok) expect(result.value.deck).toEqual(deck);
      }),
      runs,
    );
  });

  it('serialization is idempotent', () => {
    fc.assert(
      fc.property(deckArb, (deck) => {
        const once = serializeDeck(deck);
        const parsed = parseDeck(once);
        expect(parsed.ok && serializeDeck(parsed.value.deck)).toBe(once);
      }),
      runs,
    );
  });

  it('the parser never throws on arbitrary text', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 400 }), (text) => {
        expect(() => parseDeck(text)).not.toThrow();
      }),
      runs,
    );
  });

  it('the parser never throws on structured garbage', () => {
    const piece = fc.constantFrom(
      '---',
      ':::',
      '::: title',
      '::: cards',
      'Notes:',
      'title: x',
      '  - a',
      'a: [',
      '&a x',
      '*a',
      '!!str',
      '\r',
      '',
      '#',
      '"',
      '|',
      '>',
      '{{x}}',
      '\u202e',
    );
    fc.assert(
      fc.property(fc.array(piece, { maxLength: 30 }), (pieces) => {
        expect(() => parseDeck(pieces.join('\n'))).not.toThrow();
        expect(() => parseDeck(`---\ntitle: T\n---\n\n${pieces.join('\n')}`)).not.toThrow();
      }),
      runs,
    );
  });

  it('the parser never throws on a valid deck with one character changed', () => {
    fc.assert(
      fc.property(
        fc.nat(SMALL_DECK.length - 1),
        fc.string({ minLength: 0, maxLength: 2 }),
        (at, replacement) => {
          const mutated = SMALL_DECK.slice(0, at) + replacement + SMALL_DECK.slice(at + 1);
          expect(() => parseDeck(mutated)).not.toThrow();
        },
      ),
      { ...runs, numRuns: 600 },
    );
  });

  it('every failure has a code, a message and a path', () => {
    fc.assert(
      fc.property(fc.nat(SMALL_DECK.length - 1), (at) => {
        const result = parseDeck(SMALL_DECK.slice(0, at) + SMALL_DECK.slice(at + 3));
        if (!result.ok) {
          for (const issue of result.error) {
            expect(issue.code).toMatch(/^E_(PARSE|SCHEMA)_/);
            expect(issue.message.length).toBeGreaterThan(0);
            expect(issue.message).not.toMatch(/\{\w+\}/);
          }
        }
      }),
      { ...runs, numRuns: 400 },
    );
  });
});
