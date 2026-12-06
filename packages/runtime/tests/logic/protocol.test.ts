import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { DEFAULTS } from '../../src/config/defaults';
import { applyMessage, maxLamport } from '../../src/logic/apply';
import { decode, encode, validateMessage } from '../../src/logic/codec';
import type { Message } from '../../src/logic/protocol';
import {
  type Stroke,
  type SyncState,
  initialState,
  mergeState,
  visibleMarks,
  visibleStrokes,
} from '../../src/logic/state';

const D = 'deck1';
const base = { v: 1 as const, d: D, id: 'peer', n: 1, l: 5 };
const stroke = (id: string, l: number, slide = 0): Stroke => ({
  id,
  slide,
  tool: 'pen',
  color: 0,
  pts: [0, 0, 1, 1],
  l,
});

describe('codec', () => {
  it('round-trips every kind', () => {
    const s = initialState(0);
    const msgs: Message[] = [
      { ...base, k: 'hello' },
      { ...base, k: 'beat', fp: '1.a' },
      { ...base, k: 'nav', slide: 2, step: 1, tEl: 5000 },
      { ...base, k: 'blackout', mode: 'white' },
      { ...base, k: 'timer', timer: { running: true, baseMs: 1, since: 2 } },
      { ...base, k: 'stroke', stroke: stroke('a', 5) },
      {
        ...base,
        k: 'mark',
        mark: {
          id: 'm',
          slide: 1,
          kind: 'box',
          x: 0,
          y: 0,
          x2: 1,
          y2: 1,
          n: 1,
          text: 'fix',
          done: false,
          ref: '',
          l: 5,
        },
      },
      { ...base, k: 'del', of: 'stroke', target: 'a' },
      { ...base, k: 'clear', slide: 3 },
      { ...base, k: 'ptr', on: true, x: 0.5, y: 0.5, slide: 1 },
      { ...base, k: 'live', slide: 1, tool: 'highlighter', color: 2, at: 0, pts: [0.1, 0.2] },
      { ...base, k: 'live', slide: 1, tool: 'pen', color: 0, at: 0, pts: [] },
      { ...base, k: 'state', state: s },
    ];
    for (const m of msgs) {
      const text = encode(m);
      expect(text, m.k).not.toBeNull();
      expect(decode(text, D), m.k).toEqual(m);
    }
  });
  it('ignores unknown fields and rebuilds a clean object', () => {
    const raw = JSON.stringify({
      ...base,
      k: 'nav',
      slide: 1,
      step: 0,
      tEl: 0,
      evil: '<script>',
      __proto__: { x: 1 },
    });
    const msg = decode(raw, D);
    expect(msg).toEqual({ ...base, k: 'nav', slide: 1, step: 0, tEl: 0 });
    expect(msg).not.toHaveProperty('evil');
  });
  it('rejects wrong version, deck, kind and shapes', () => {
    const bad: unknown[] = [
      { ...base, v: 2, k: 'beat' },
      { ...base, d: 'other', k: 'beat' },
      { ...base, k: 'explode' },
      { ...base, k: 'nav', slide: -1, step: 0, tEl: 0 },
      { ...base, k: 'nav', slide: 1.5, step: 0, tEl: 0 },
      { ...base, k: 'ptr', on: 'yes', x: 0, y: 0, slide: 0 },
      { ...base, k: 'stroke', stroke: { ...stroke('a', 1), pts: [0, 0, 1] } },
      { ...base, k: 'stroke', stroke: { ...stroke('a', 1), color: 99 } },
      { ...base, id: '', k: 'beat' },
      null,
      [],
      'text',
    ];
    for (const b of bad) expect(validateMessage(b, D)).toBeNull();
  });
  it('rejects oversize text and oversize strokes', () => {
    expect(decode('x'.repeat(DEFAULTS.maxStateChars + 1), D)).toBeNull();
    const huge = {
      ...base,
      k: 'stroke',
      stroke: { ...stroke('a', 1), pts: new Array((DEFAULTS.maxStrokePoints + 1) * 2).fill(0.5) },
    };
    expect(validateMessage(huge, D)).toBeNull();
    const bigId = { ...base, k: 'stroke', stroke: stroke('x'.repeat(DEFAULTS.maxIdChars + 1), 1) };
    expect(encode(bigId as Message)).not.toBeNull();
    expect(decode(JSON.stringify(bigId), D)).toBeNull();
  });
  it('refuses to encode a message above the cap', () => {
    const many: Record<string, Stroke> = {};
    for (let i = 0; i < 400; i++)
      many[`s${i}`] = {
        ...stroke(`s${i}`, i),
        pts: Array.from({ length: 600 }, (_, j) => (j % 7) / 7),
      };
    expect(
      encode({ ...base, k: 'state', state: { ...initialState(0), strokes: many } }),
    ).toBeNull();
  });
  it('never throws on arbitrary input (property)', () => {
    fc.assert(
      fc.property(fc.anything(), (x) => {
        expect(() => validateMessage(x, D)).not.toThrow();
        expect(() => decode(typeof x === 'string' ? x : JSON.stringify(x), D)).not.toThrow();
      }),
      { numRuns: 400 },
    );
  });
  it('never accepts text above the state cap (property)', () => {
    fc.assert(
      fc.property(
        fc.string({
          minLength: DEFAULTS.maxStateChars + 1,
          maxLength: DEFAULTS.maxStateChars + 50,
        }),
        (s) => decode(s, D) === null,
      ),
      { numRuns: 3 },
    );
  });
});

const arbStroke = fc.record({
  id: fc.constantFrom('a', 'b', 'c', 'd'),
  slide: fc.integer({ min: 0, max: 3 }),
  tool: fc.constantFrom('pen' as const, 'highlighter' as const),
  color: fc.integer({ min: 0, max: 3 }),
  pts: fc.constantFrom([0, 0, 1, 1], [0.2, 0.2, 0.4, 0.4]),
  l: fc.integer({ min: 1, max: 20 }),
});
const arbState: fc.Arbitrary<SyncState> = fc
  .record({
    nl: fc.integer({ min: 0, max: 20 }),
    from: fc.constantFrom('p', 'q'),
    slide: fc.integer({ min: 0, max: 5 }),
    strokes: fc.array(arbStroke, { maxLength: 5 }),
    dead: fc.array(fc.constantFrom('a', 'b', 'c', 'd'), { maxLength: 3 }),
    clear: fc.integer({ min: 0, max: 20 }),
  })
  .map((r) => ({
    ...initialState(0),
    nav: { v: { slide: r.slide, step: 0, tEl: 0 }, l: r.nl, from: r.from },
    strokes: Object.fromEntries(r.strokes.map((s) => [s.id, s])),
    dead: Object.fromEntries(r.dead.map((d) => [d, true as const])),
    clears: { 0: r.clear },
  }));

describe('merge convergence (property)', () => {
  const eq = (a: SyncState, b: SyncState) => expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  const canon = (s: SyncState): SyncState =>
    JSON.parse(
      JSON.stringify(s, (_k, v: unknown) =>
        v && typeof v === 'object' && !Array.isArray(v)
          ? Object.fromEntries(Object.entries(v).sort(([x], [y]) => x.localeCompare(y)))
          : v,
      ),
    ) as SyncState;
  it('is commutative, associative and idempotent', () => {
    fc.assert(
      fc.property(arbState, arbState, arbState, (a, b, c) => {
        eq(canon(mergeState(a, b)), canon(mergeState(b, a)));
        eq(canon(mergeState(mergeState(a, b), c)), canon(mergeState(a, mergeState(b, c))));
        eq(canon(mergeState(a, a)), canon(a));
      }),
      { numRuns: 300 },
    );
  });
  it('lets two peers converge when messages arrive in any order (property)', () => {
    const msgs: Message[] = [
      { ...base, l: 1, k: 'nav', slide: 1, step: 0, tEl: 0 },
      { ...base, id: 'q', l: 2, k: 'nav', slide: 2, step: 0, tEl: 0 },
      { ...base, l: 3, k: 'stroke', stroke: stroke('a', 3) },
      { ...base, id: 'q', l: 4, k: 'del', of: 'stroke', target: 'a' },
      { ...base, l: 5, k: 'stroke', stroke: stroke('b', 5) },
      { ...base, id: 'q', l: 6, k: 'clear', slide: 0 },
      { ...base, l: 7, k: 'stroke', stroke: stroke('c', 7) },
    ];
    fc.assert(
      fc.property(fc.shuffledSubarray(msgs, { minLength: 7 }), (order) => {
        const fold = (list: Message[]) => canon(list.reduce(applyMessage, initialState(0)));
        eq(fold(order), fold(msgs));
      }),
      { numRuns: 100 },
    );
  });
});

describe('state helpers', () => {
  it('hides cleared and removed items and orders by lamport', () => {
    let s = initialState(0);
    for (const m of [
      { ...base, l: 1, k: 'stroke', stroke: stroke('a', 1) },
      { ...base, l: 2, k: 'stroke', stroke: stroke('b', 2) },
      { ...base, l: 3, k: 'clear', slide: 0 },
      { ...base, l: 4, k: 'stroke', stroke: stroke('c', 4) },
      { ...base, l: 5, k: 'stroke', stroke: stroke('d', 5) },
      { ...base, l: 6, k: 'del', of: 'stroke', target: 'd' },
    ] as Message[])
      s = applyMessage(s, m);
    expect(visibleStrokes(s, 0).map((x) => x.id)).toEqual(['c']);
    expect(visibleMarks(s, 0)).toEqual([]);
    expect(maxLamport(s)).toBe(5);
  });
  it('leaves state alone for ephemeral messages', () => {
    const s = initialState(0);
    expect(applyMessage(s, { ...base, k: 'ptr', on: true, x: 0, y: 0, slide: 0 })).toBe(s);
  });
});

describe('state validation', () => {
  const ok = initialState(0);
  const wrap = (state: unknown) => validateMessage({ ...base, k: 'state', state }, D);
  it('accepts a valid snapshot and rejects broken parts', () => {
    expect(wrap(ok)).not.toBeNull();
    const bad: unknown[] = [
      { ...ok, nav: { v: { slide: -1, step: 0, tEl: 0 }, l: 0, from: 'x' } },
      { ...ok, blackout: { v: 'purple', l: 0, from: 'x' } },
      { ...ok, timer: { v: { running: 'yes' }, l: 0, from: 'x' } },
      { ...ok, strokes: { a: { ...stroke('b', 1) } } },
      { ...ok, marks: { m: 1 } },
      { ...ok, clears: { x: 1 } },
      { ...ok, clears: { 0: -1 } },
      { ...ok, dead: { a: false } },
      { ...ok, dead: 5 },
      { ...ok, strokes: [] },
      5,
    ];
    for (const b of bad) expect(wrap(b)).toBeNull();
  });
});
