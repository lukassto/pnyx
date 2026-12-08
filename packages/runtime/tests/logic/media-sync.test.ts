import { describe, expect, it } from 'vitest';
import { decode, encode } from '../../src/logic/codec';
import { createSession } from '../../src/logic/session';
import { initialState } from '../../src/logic/state';
import { validState } from '../../src/logic/state-codec';
import { fakeClock, transportPair } from '../helpers/fakes';
import { mapDeckKey, mapKey, shouldIgnoreKey } from '../../src/logic/keys';

const limits = { total: 3, steps: [0, 0, 0] };

function pair() {
  const clock = fakeClock();
  const [ta, tb] = transportPair();
  const mk = (id: string, t: typeof ta) =>
    createSession({ deckId: 'd', id, limits, clock, transports: [t] });
  return { deck: mk('deck', ta), notes: mk('notes', tb) };
}

describe('the demo flag', () => {
  it('starts closed and follows a write on either page', () => {
    const { deck, notes } = pair();
    expect(deck.state().demo.v).toBe(false);
    notes.demo(true);
    expect(deck.state().demo.v).toBe(true);
    expect(notes.state().demo.v).toBe(true);
    deck.demo(false);
    expect(notes.state().demo.v).toBe(false);
  });

  it('writes nothing when the flag already has the value', () => {
    const { deck } = pair();
    const before = deck.state().demo.l;
    deck.demo(false);
    expect(deck.state().demo.l).toBe(before);
    deck.demo(true);
    deck.demo(true);
    expect(deck.state().demo.l).toBe(before + 1);
  });

  it('reaches a page that joins later through the snapshot', () => {
    const { deck } = pair();
    deck.demo(true);
    const late = createSession({
      deckId: 'd',
      id: 'late',
      limits,
      clock: fakeClock(),
      transports: [],
    });
    expect(late.adopt(deck.snapshot() ?? '')).toBe(true);
    expect(late.state().demo.v).toBe(true);
  });
});

describe('messages and states', () => {
  it('round trips the demo message and refuses a non-boolean', () => {
    const msg = { v: 1 as const, d: 'd', id: 'a', n: 1, l: 1, k: 'demo' as const, open: true };
    expect(decode(encode(msg), 'd')).toMatchObject({ k: 'demo', open: true });
    for (const open of ['yes', 1, null, undefined, {}])
      expect(decode(JSON.stringify({ ...msg, open }), 'd')).toBeNull();
  });

  it('reads a state of a page that predates the flag as a closed demo', () => {
    const old = JSON.parse(JSON.stringify(initialState(0))) as Record<string, unknown>;
    delete old.demo;
    expect(validState(old)?.demo.v).toBe(false);
    expect(validState({ ...old, demo: { v: 'open', l: 0, from: 'x' } })).toBeNull();
    expect(validState({ ...old, demo: { v: true, l: -1, from: 'x' } })).toBeNull();
  });
});

describe('keys of video and demo slides', () => {
  it('maps U on both pages and K on the deck page only', () => {
    expect(mapDeckKey({ key: 'u' })).toEqual({ t: 'demo' });
    expect(mapDeckKey({ key: 'U' })).toEqual({ t: 'demo' });
    expect(mapKey({ key: 'u' }, 'notes')).toEqual({ t: 'demo' });
    expect(mapDeckKey({ key: 'k' })).toEqual({ t: 'media' });
    expect(mapKey({ key: 'k' }, 'notes')).toBeNull();
    expect(mapDeckKey({ key: 'u', ctrlKey: true })).toBeNull();
    expect(mapDeckKey({ key: 'u', metaKey: true })).toBeNull();
  });

  it('leaves Space and the side arrows to a focused video', () => {
    for (const key of [' ', 'ArrowLeft', 'ArrowRight'])
      expect(shouldIgnoreKey({ key }, 'VIDEO', false), key).toBe(true);
    for (const key of ['PageDown', 'u', 'k', 'Escape'])
      expect(shouldIgnoreKey({ key }, 'VIDEO', false), key).toBe(false);
    expect(shouldIgnoreKey({ key: ' ' }, 'DIV', false)).toBe(false);
  });
});
