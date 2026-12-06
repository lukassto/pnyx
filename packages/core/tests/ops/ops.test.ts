import { describe, expect, it } from 'vitest';
import { applyOperations } from '../../src/ops/apply';
import { parseDeck } from '../../src/parse/parse-deck';
import { SMALL_DECK } from '../fixtures/decks';

const base = () => {
  const r = parseDeck(SMALL_DECK);
  if (!r.ok) throw new Error('fixture');
  return r.value.deck;
};
const codes = (r: ReturnType<typeof applyOperations>) => (r.ok ? [] : r.error.map((i) => i.code));
const statement = { type: 'statement', text: 'Added slide' };

describe('applyOperations', () => {
  it('adds a slide at the end, at a position and next to another slide', () => {
    const deck = base();
    const r = applyOperations(deck, {
      operations: [
        { op: 'addSlide', slide: statement },
        { op: 'addSlide', slide: { ...statement, text: 'First' }, at: 1 },
        {
          op: 'addSlide',
          slide: { ...statement, text: 'After opening' },
          at: { after: 'opening' },
        },
      ],
    });
    expect(
      r.ok && r.value.deck.slides.map((s) => (s.type === 'statement' ? s.text : s.id)),
    ).toEqual(['First', 'opening', 'After opening', 'ideas', 'Added slide']);
    expect(deck.slides).toHaveLength(2);
    expect(r.ok && r.value.diff.map((d) => d.kind)).toEqual(['add', 'add', 'add']);
  });

  it('updates fields, removes fields with null and keeps the type', () => {
    const r = applyOperations(base(), {
      operations: [
        { op: 'updateSlide', target: 'opening', patch: { subtitle: null, kicker: 'Hi' } },
      ],
    });
    expect(r.ok && r.value.deck.slides[0]).toMatchObject({ kicker: 'Hi', title: 'Hello world' });
    expect(r.ok && 'subtitle' in (r.value.deck.slides[0] ?? {})).toBe(false);
    expect(
      codes(
        applyOperations(base(), {
          operations: [{ op: 'updateSlide', target: 1, patch: { type: 'cards' } }],
        }),
      ),
    ).toEqual(['E_OP_TYPE_CHANGE']);
  });

  it('moves, removes and sets notes by id or number', () => {
    const r = applyOperations(base(), {
      operations: [
        { op: 'moveSlide', target: 'ideas', to: 1 },
        { op: 'setNotes', target: 2, notes: '  New notes  ' },
        { op: 'removeSlide', target: 'ideas' },
      ],
    });
    expect(r.ok && r.value.deck.slides.map((s) => s.id)).toEqual(['opening']);
    expect(r.ok && r.value.deck.slides[0]?.notes).toBe('New notes');
    const moved = applyOperations(base(), {
      operations: [{ op: 'moveSlide', target: 1, to: { after: 'ideas' } }],
    });
    expect(moved.ok && moved.value.deck.slides.map((s) => s.id)).toEqual(['ideas', 'opening']);
  });

  it('sets theme and meta, and null removes a meta field', () => {
    const r = applyOperations(base(), {
      operations: [
        { op: 'setTheme', theme: 'mono-bw' },
        { op: 'setMeta', meta: { duration: null, lang: 'de' } },
      ],
    });
    expect(r.ok && r.value.deck.meta).toMatchObject({ theme: 'mono-bw', lang: 'de' });
    expect(r.ok && 'duration' in r.value.deck.meta).toBe(false);
  });

  it('is atomic: one bad operation changes nothing and all problems are reported', () => {
    const deck = base();
    const before = structuredClone(deck);
    const r = applyOperations(deck, {
      operations: [
        { op: 'addSlide', slide: statement },
        { op: 'removeSlide', target: 'missing' },
        { op: 'moveSlide', target: 1, to: 99 },
      ],
    });
    expect(r.ok).toBe(false);
    expect(deck).toEqual(before);
    const single = applyOperations(deck, {
      operations: [
        { op: 'addSlide', slide: statement },
        { op: 'removeSlide', target: 'missing' },
      ],
    });
    expect(single.ok ? [] : single.error[0]).toMatchObject({
      code: 'E_OP_TARGET_NOT_FOUND',
      path: 'operations[1].target',
    });
    expect(single.ok ? '' : single.error[0]?.message).toContain('opening');
  });

  it('validates the resulting deck with the same schema', () => {
    expect(
      codes(
        applyOperations(base(), {
          operations: [{ op: 'updateSlide', target: 1, patch: { title: '<b>x</b>' } }],
        }),
      ),
    ).toEqual(['E_SCHEMA_HTML_NOT_ALLOWED']);
    expect(
      codes(
        applyOperations(base(), {
          operations: [
            { op: 'removeSlide', target: 1 },
            { op: 'removeSlide', target: 1 },
          ],
        }),
      ),
    ).toEqual(['E_SCHEMA_NO_SLIDES']);
    expect(
      codes(applyOperations(base(), { operations: [{ op: 'setMeta', meta: { color: 'red' } }] })),
    ).toEqual(['E_SCHEMA_UNKNOWN_FIELD']);
    expect(
      codes(applyOperations(base(), { operations: [{ op: 'setTheme', theme: 'nope' }] })),
    ).toEqual(['E_THEME_UNKNOWN']);
  });

  it('rejects malformed batches with codes', () => {
    expect(codes(applyOperations(base(), { operations: [] }))).toEqual(['E_SCHEMA_TOO_FEW_ITEMS']);
    expect(codes(applyOperations(base(), { operations: [{ op: 'explode' }] }))).toEqual([
      'E_OP_UNKNOWN_OPERATION',
    ]);
    expect(
      codes(
        applyOperations(base(), { operations: Array(101).fill({ op: 'removeSlide', target: 1 }) }),
      ),
    ).toEqual(['E_OP_TOO_MANY']);
    expect(
      codes(
        applyOperations(base(), { operations: [{ op: 'addSlide', slide: { type: 'title' } }] }),
      ),
    ).toEqual(['E_SCHEMA_REQUIRED']);
    expect(codes(applyOperations(base(), 'nope'))).not.toEqual([]);
  });

  it('refuses an existing id and an invalid position', () => {
    expect(
      codes(
        applyOperations(base(), {
          operations: [{ op: 'addSlide', slide: { ...statement, id: 'opening' } }],
        }),
      ),
    ).toEqual(['E_OP_ID_EXISTS']);
    expect(
      codes(
        applyOperations(base(), {
          operations: [{ op: 'updateSlide', target: 'ideas', patch: { id: 'opening' } }],
        }),
      ),
    ).toEqual(['E_OP_ID_EXISTS']);
    expect(
      codes(applyOperations(base(), { operations: [{ op: 'addSlide', slide: statement, at: 9 }] })),
    ).toEqual(['E_OP_POSITION_INVALID']);
  });

  it('dry run returns a preview and a diff summary without applying', () => {
    const deck = base();
    const r = applyOperations(
      deck,
      {
        operations: [
          { op: 'removeSlide', target: 'ideas' },
          { op: 'setTheme', theme: 'mono-bw' },
        ],
      },
      { dryRun: true },
    );
    expect(r.ok && r.value.applied).toBe(false);
    expect(r.ok && r.value.diff.map((d) => d.message)).toEqual([
      'Remove slide "ideas".',
      'Set the theme to "mono-bw".',
    ]);
    expect(r.ok && r.value.deck.slides).toHaveLength(1);
    expect(deck.slides).toHaveLength(2);
    const viaBatch = applyOperations(deck, {
      dryRun: true,
      operations: [{ op: 'removeSlide', target: 1 }],
    });
    expect(viaBatch.ok && viaBatch.value.applied).toBe(false);
    const real = applyOperations(deck, { operations: [{ op: 'removeSlide', target: 1 }] });
    expect(real.ok && real.value.applied).toBe(true);
  });

  it('the result serializes and parses back', async () => {
    const { serializeDeck } = await import('../../src/parse/serialize');
    const r = applyOperations(base(), { operations: [{ op: 'addSlide', slide: statement }] });
    if (!r.ok) throw new Error('unexpected');
    const again = parseDeck(serializeDeck(r.value.deck));
    expect(again.ok && again.value.deck).toEqual(r.value.deck);
  });
});
