import { describe, expect, it } from 'vitest';
import { applyMessage, maxLamport } from '../../src/logic/apply';
import { decode, encode, validateMessage } from '../../src/logic/codec';
import { mapKey } from '../../src/logic/keys';
import { fingerprint, initialState, mergeState } from '../../src/logic/state';
import { validState } from '../../src/logic/state-codec';

const D = 'deck1';
const base = { v: 1 as const, d: D, id: 'peer', n: 1, l: 7 };

describe('the motion pause in the sync protocol', () => {
  it('round-trips and folds into the state as a register', () => {
    const text = encode({ ...base, k: 'motion', paused: true });
    const msg = decode(text, D);
    expect(msg).toMatchObject({ k: 'motion', paused: true });
    const s = applyMessage(initialState(0), msg as never);
    expect(s.motion).toEqual({ v: true, l: 7, from: 'peer' });
    expect(maxLamport(s)).toBe(7);
    expect(fingerprint(s)).not.toBe(fingerprint(initialState(0)));
  });
  it('rejects a pause that is not a boolean', () => {
    for (const paused of ['true', 1, null, undefined, {}])
      expect(validateMessage({ ...base, k: 'motion', paused }, D)).toBeNull();
  });
  it('lets the newer write win on both pages', () => {
    const a = applyMessage(initialState(0), { ...base, k: 'motion', paused: true });
    const b = applyMessage(initialState(0), {
      ...base,
      l: 9,
      id: 'other',
      k: 'motion',
      paused: false,
    });
    expect(mergeState(a, b).motion.v).toBe(false);
    expect(mergeState(b, a).motion.v).toBe(false);
  });
  it('reads a state from a page without the pause as running', () => {
    const old = JSON.parse(JSON.stringify(initialState(0))) as Record<string, unknown>;
    delete old.motion;
    expect(validState(old)?.motion.v).toBe(false);
    expect(validState({ ...old, motion: { v: 'yes', l: 1, from: 'x' } })).toBeNull();
  });
});

describe('the pause key', () => {
  it('is Shift+P and Pause on both pages, while P alone stays the pointer', () => {
    for (const page of ['deck', 'notes'] as const) {
      expect(mapKey({ key: 'P', shiftKey: true }, page)).toEqual({ t: 'motion' });
      expect(mapKey({ key: 'Pause' }, page)).toEqual({ t: 'motion' });
    }
    expect(mapKey({ key: 'p' }, 'notes')).toEqual({ t: 'tool', tool: 'pointer' });
    expect(mapKey({ key: 'p' }, 'deck')).toBeNull();
  });
});
