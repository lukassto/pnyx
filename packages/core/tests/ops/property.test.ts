import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { applyOperations } from '../../src/ops/apply';
import { deckArb, line, notes } from '../fixtures/arbitraries';

const runs = { seed: 20261202, numRuns: 150 };

describe('operation properties', () => {
  it('setNotes is idempotent', () => {
    fc.assert(
      fc.property(deckArb, notes, (deck, text) => {
        const op = { operations: [{ op: 'setNotes', target: 1, notes: text }] };
        const once = applyOperations(deck, op);
        if (!once.ok) return;
        const twice = applyOperations(once.value.deck, op);
        expect(twice.ok && twice.value.deck).toEqual(once.value.deck);
      }),
      runs,
    );
  });

  it('moving a slide to its own place changes nothing', () => {
    fc.assert(
      fc.property(deckArb, (deck) => {
        const r = applyOperations(deck, { operations: [{ op: 'moveSlide', target: 1, to: 1 }] });
        expect(r.ok && r.value.deck.slides).toEqual(deck.slides);
      }),
      runs,
    );
  });

  it('add then remove restores the deck', () => {
    fc.assert(
      fc.property(deckArb, line, (deck, text) => {
        const added = applyOperations(deck, {
          operations: [{ op: 'addSlide', slide: { type: 'statement', text, id: 'zz-added' } }],
        });
        if (!added.ok) return;
        const removed = applyOperations(added.value.deck, {
          operations: [{ op: 'removeSlide', target: 'zz-added' }],
        });
        expect(removed.ok && removed.value.deck).toEqual(deck);
      }),
      runs,
    );
  });

  it('a failing batch never changes the input', () => {
    fc.assert(
      fc.property(deckArb, (deck) => {
        const before = structuredClone(deck);
        applyOperations(deck, {
          operations: [
            { op: 'setNotes', target: 1, notes: 'x' },
            { op: 'removeSlide', target: 'nope' },
          ],
        });
        expect(deck).toEqual(before);
      }),
      runs,
    );
  });
});
