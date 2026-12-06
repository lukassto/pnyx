import { describe, expect, it } from 'vitest';
import type { Message } from '../../src/logic/protocol';
import { createLiveAssembler, isEphemeral, remoteEvent } from '../../src/logic/session-incoming';

const base = { v: 1 as const, d: 'deck', id: 'a', n: 0, l: 0 };
type Live = Extract<Message, { k: 'live' }>;
const live = (at: number, pts: number[], id = 'a'): Live => ({
  ...base,
  id,
  k: 'live',
  slide: 1,
  tool: 'pen',
  color: 0,
  at,
  pts,
});

describe('remoteEvent', () => {
  it('names the ephemeral kinds and nothing else', () => {
    expect(isEphemeral({ ...base, k: 'ptr', on: true, x: 0, y: 0, slide: 0 })).toBe(true);
    expect(isEphemeral({ ...base, k: 'hello' })).toBe(false);
    expect(isEphemeral({ ...base, k: 'clear', slide: 0 })).toBe(false);
  });
  it('turns a draft message into the two corners of the event', () => {
    const msg = {
      ...base,
      k: 'draft' as const,
      on: true,
      kind: 'box' as const,
      slide: 2,
      x: 0.1,
      y: 0.2,
      x2: 0.3,
      y2: 0.4,
    };
    expect(remoteEvent(msg)).toEqual({
      t: 'draft',
      on: true,
      kind: 'box',
      slide: 2,
      a: [0.1, 0.2],
      b: [0.3, 0.4],
    });
  });
  it('keeps the pointer and cursor kinds apart', () => {
    const msg = { ...base, on: true, x: 0.5, y: 0.5, slide: 3 };
    expect(remoteEvent({ ...msg, k: 'ptr' }).t).toBe('ptr');
    expect(remoteEvent({ ...msg, k: 'cur' }).t).toBe('cur');
  });
});

describe('createLiveAssembler', () => {
  it('joins deltas of one stroke in order', () => {
    const assemble = createLiveAssembler();
    expect(assemble(live(0, [0, 0, 1, 1]))).toMatchObject({ pts: [0, 0, 1, 1] });
    expect(assemble(live(2, [2, 2]))).toMatchObject({ pts: [0, 0, 1, 1, 2, 2] });
  });
  it('drops the line after a gap instead of drawing a broken one', () => {
    const assemble = createLiveAssembler();
    assemble(live(0, [0, 0]));
    expect(assemble(live(5, [9, 9]))).toMatchObject({ pts: [] });
    expect(assemble(live(6, [9, 9]))).toMatchObject({ pts: [] });
  });
  it('keeps strokes of different senders apart', () => {
    const assemble = createLiveAssembler();
    assemble(live(0, [0, 0], 'a'));
    assemble(live(0, [5, 5], 'b'));
    expect(assemble(live(1, [1, 1], 'a'))).toMatchObject({ pts: [0, 0, 1, 1] });
  });
});
