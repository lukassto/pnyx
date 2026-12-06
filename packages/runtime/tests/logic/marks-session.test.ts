import { describe, expect, it } from 'vitest';
import { decode, encode } from '../../src/logic/codec';
import { validMark } from '../../src/logic/protocol';
import { createSession } from '../../src/logic/session';
import { createDrawOps } from '../../src/logic/session-draw';
import { visibleMarks } from '../../src/logic/state';
import { fakeClock, transportPair } from '../helpers/fakes';

const D = 'deckM';
const limits = { total: 3, steps: [0, 0, 0] };
function pair() {
  const clock = fakeClock();
  const [ta, tb] = transportPair();
  const mk = (id: string, t: typeof ta) =>
    createSession({ deckId: D, id, limits, clock, transports: [t], draw: createDrawOps });
  return { a: mk('aaa', ta), b: mk('bbb', tb) };
}
const pin = { kind: 'pin' as const, a: [0.3, 0.4] as const, b: [0.3, 0.4] as const };

describe('marks in a session', () => {
  it('numbers marks from one and reuses the number of a deleted one', () => {
    const { a } = pair();
    const m1 = a.addMark(0, pin)!;
    a.addMark(1, pin);
    expect(visibleMarks(a.state()).map((m) => m.n)).toEqual([1, 2]);
    a.removeMark(m1);
    a.addMark(0, { ...pin, text: 'new' });
    expect(visibleMarks(a.state()).map((m) => [m.n, m.text])).toEqual([
      [1, 'new'],
      [2, ''],
    ]);
  });
  it('edits text and done on both pages and keeps the number', () => {
    const { a, b } = pair();
    const id = a.addMark(0, { ...pin, ref: 'Heading: A' })!;
    expect(a.editMark(id, { text: 'fix chart' })).toBe(true);
    a.editMark(id, { done: true });
    expect(b.state().marks[id]).toMatchObject({
      n: 1,
      text: 'fix chart',
      done: true,
      ref: 'Heading: A',
    });
  });
  it('cuts text at the limit and refuses unknown or deleted marks', () => {
    const { a } = pair();
    const id = a.addMark(0, pin)!;
    a.editMark(id, { text: 'x'.repeat(500) });
    expect(a.state().marks[id]?.text).toHaveLength(280);
    expect(a.editMark('nope', { text: 'x' })).toBe(false);
    expect(a.removeMark(id)).toBe(true);
    expect(a.removeMark(id)).toBe(false);
    expect(a.editMark(id, { text: 'late' })).toBe(false);
  });
  it('deleting shows nowhere, and a restore with the same number comes back on both pages', () => {
    const { a, b } = pair();
    const id = a.addMark(2, { ...pin, text: 'keep' })!;
    a.removeMark(id);
    expect(visibleMarks(b.state())).toEqual([]);
    a.addMark(2, { ...pin, n: 1, text: 'keep' });
    expect(visibleMarks(b.state()).map((m) => [m.n, m.text, m.slide])).toEqual([[1, 'keep', 2]]);
  });
  it('keeps marks when the slide is cleared, which only clears drawings', () => {
    const { a, b } = pair();
    a.addMark(0, pin);
    a.addStroke(0, 'pen', 0, [0.1, 0.1, 0.9, 0.9]);
    a.clear(0);
    expect(visibleMarks(b.state(), 0)).toHaveLength(1);
    expect(Object.keys(b.state().strokes)).toHaveLength(1);
  });
  it('restores stored marks with their ids so a page that still has them shows no doubles', () => {
    const { a, b } = pair();
    const id = a.addMark(1, { ...pin, text: 'one' })!;
    const stored = visibleMarks(a.state());
    const reloaded = createSession({
      deckId: D,
      id: 'ccc',
      limits,
      clock: fakeClock(),
      transports: [],
      draw: createDrawOps,
    });
    reloaded.restoreMarks(stored);
    expect(reloaded.state().marks[id]).toMatchObject({ n: 1, text: 'one' });
    b.restoreMarks(stored);
    expect(visibleMarks(b.state())).toHaveLength(1);
    expect(a.undo(1)).toBe(true);
  });
  it('undoes a drop and redoes it with the same text and number', () => {
    const { a } = pair();
    a.addMark(0, { ...pin, text: 'redo me' });
    expect(a.undo(0)).toBe(true);
    expect(visibleMarks(a.state())).toEqual([]);
    expect(a.redo(0)).toBe(true);
    expect(visibleMarks(a.state())[0]).toMatchObject({ n: 1, text: 'redo me' });
  });
  it('limits the marks of one slide', () => {
    const { a } = pair();
    for (let i = 0; i < 41; i++) a.addMark(0, pin);
    expect(visibleMarks(a.state(), 0)).toHaveLength(40);
    expect(a.addMark(0, pin)).toBeNull();
  });
  it('hands the state to the next page and adopts only valid snapshots', () => {
    const { a } = pair();
    a.addMark(0, { ...pin, text: 'carry' });
    const snap = a.snapshot()!;
    const next = createSession({
      deckId: D,
      id: 'ddd',
      limits,
      clock: fakeClock(),
      transports: [],
      draw: createDrawOps,
    });
    expect(next.adopt(snap)).toBe(true);
    expect(visibleMarks(next.state())[0]?.text).toBe('carry');
    expect(next.adopt('not json')).toBe(false);
    expect(next.adopt(snap.replace(D, 'other'))).toBe(false);
  });
  it('reports its transports', () => {
    const { a } = pair();
    expect(a.transports()).toEqual(['broadcast']);
    a.reconnect();
  });
});

describe('mark messages', () => {
  const base = { v: 1 as const, d: D, id: 'x', n: 0, l: 3, k: 'mark' as const };
  const mark = { id: 'm', slide: 0, kind: 'pin', x: 0.5, y: 0.5, x2: 0.5, y2: 0.5, l: 3 };
  it('accepts a mark of the earlier shape and fills the new fields', () => {
    const msg = decode(JSON.stringify({ ...base, mark }), D);
    expect(msg?.k === 'mark' && msg.mark).toMatchObject({ n: 0, text: '', done: false, ref: '' });
  });
  it('rejects bad text, numbers and flags', () => {
    for (const bad of [
      { text: 'a\nb' },
      { text: 'x'.repeat(281) },
      { text: 5 },
      { n: -1 },
      { n: 1.5 },
      { done: 'yes' },
      { ref: 'y'.repeat(81) },
    ])
      expect(validMark({ ...mark, ...bad }), JSON.stringify(bad)).toBeNull();
    expect(validMark({ ...mark, text: '', n: 3, done: true })).toMatchObject({ n: 3, done: true });
  });
  it('round-trips through encode and decode', () => {
    const full = { ...mark, n: 2, text: 'fix <b>chart</b>', done: true, ref: 'Heading: A' };
    const text = encode({ ...base, mark: full } as never)!;
    expect(decode(text, D)).toMatchObject({ mark: full });
  });
});
