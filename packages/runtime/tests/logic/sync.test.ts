import { describe, expect, it } from 'vitest';
import { DEFAULTS } from '../../src/config/defaults';
import { encode } from '../../src/logic/codec';
import { createLink } from '../../src/logic/link';
import { createSession } from '../../src/logic/session';
import { createDrawOps } from '../../src/logic/session-draw';
import {
  type TransportDeps,
  channelName,
  selectTransports,
  storageKey,
} from '../../src/logic/transport';
import { FakeChannel, fakeClock, memoryStorage, transportPair } from '../helpers/fakes';

const D = 'deckX';
const limits = { total: 5, steps: [0, 2, 0, 0, 0] };

function peers(opts: { drop?: boolean } = {}) {
  const clock = fakeClock();
  const [ta, tb] = transportPair();
  const a = createSession({
    deckId: D,
    id: 'aaa',
    limits,
    clock,
    transports: [ta],
    draw: createDrawOps,
  });
  const b = createSession({
    deckId: D,
    id: 'bbb',
    limits,
    clock,
    transports: [tb],
    draw: createDrawOps,
  });
  if (opts.drop) ta.drop = tb.drop = true;
  return { clock, ta, tb, a, b };
}

describe('selectTransports', () => {
  it('uses every available transport', () => {
    FakeChannel.hubs.clear();
    const storage = memoryStorage();
    const deps: TransportDeps = {
      channel: (n) => new FakeChannel(n),
      storage,
      onStorage: () => () => undefined,
    };
    expect(selectTransports(deps, D).map((t) => t.name)).toEqual(['broadcast', 'storage']);
    expect(selectTransports({ storage, onStorage: deps.onStorage }, D).map((t) => t.name)).toEqual([
      'storage',
    ]);
    expect(selectTransports({}, D)).toEqual([]);
  });
  it('skips a transport that throws on creation (opaque origin)', () => {
    const deps: TransportDeps = {
      channel: () => {
        throw new DOMException('opaque', 'SecurityError');
      },
      storage: memoryStorage(),
      onStorage: () => () => undefined,
    };
    expect(selectTransports(deps, D).map((t) => t.name)).toEqual(['storage']);
  });
  it('names channel and key by deck', () => {
    expect(channelName(D)).toBe('pnyx:deckX');
    expect(storageKey(D)).toBe('pnyx:deckX:state');
  });
  it('storage transport sends through setItem and receives matching keys only', () => {
    const storage = memoryStorage();
    let fire: (k: string | null, v: string | null) => void = () => undefined;
    const [t] = selectTransports({ storage, onStorage: (cb) => ((fire = cb), () => undefined) }, D);
    const got: string[] = [];
    t!.subscribe((x) => got.push(x));
    t!.send('hello');
    expect(storage.map.get(storageKey(D))).toBe('hello');
    fire(storageKey(D), 'one');
    fire('other', 'two');
    fire(storageKey(D), null);
    expect(got).toEqual(['one']);
  });
});

describe('link', () => {
  it('dedupes the same message arriving on two transports and ignores its own echo', () => {
    const clock = fakeClock();
    const [a1, a2] = transportPair();
    const [b1, b2] = transportPair('storage');
    const seen: string[] = [];
    createLink({
      deckId: D,
      id: 'me',
      transports: [a2, b2],
      clock,
      onStatus: () => undefined,
      onMessage: (m) => seen.push(m.k),
      beat: () => ({ v: 1, d: D, id: 'me', n: 0, l: 0, k: 'beat', fp: 'x' }),
    });
    const text = encode({ v: 1, d: D, id: 'you', n: 7, l: 1, k: 'hello' })!;
    a1.send(text);
    b1.send(text);
    expect(seen).toEqual(['hello']);
    a1.send(encode({ v: 1, d: D, id: 'me', n: 1, l: 1, k: 'hello' })!);
    expect(seen).toEqual(['hello']);
  });
  it('drops garbage and foreign decks', () => {
    const clock = fakeClock();
    const [x, y] = transportPair();
    const seen: unknown[] = [];
    createLink({
      deckId: D,
      id: 'me',
      transports: [y],
      clock,
      onStatus: () => undefined,
      onMessage: (m) => seen.push(m),
      beat: () => ({ v: 1, d: D, id: 'me', n: 0, l: 0, k: 'beat', fp: 'x' }),
    });
    x.send('{nope');
    x.send(encode({ v: 1, d: 'other', id: 'you', n: 1, l: 1, k: 'hello' })!);
    expect(seen).toEqual([]);
  });
  it('reports waiting, synced and waiting again after missed heartbeats', () => {
    const { clock, a, b } = peers();
    const log: string[] = [];
    a.on((e) => e.t === 'status' && log.push(e.status));
    expect(a.status()).toBe('synced');
    clock.advance(DEFAULTS.heartbeatMs * 2);
    expect(a.status()).toBe('synced');
    b.close();
    clock.advance(DEFAULTS.heartbeatMs * (DEFAULTS.heartbeatMisses + 2));
    expect(a.status()).toBe('waiting');
    expect(log).toEqual(['waiting']);
  });
  it('is offline without transports', () => {
    const s = createSession({ deckId: D, id: 'solo', limits, clock: fakeClock(), transports: [] });
    expect(s.status()).toBe('offline');
    s.go({ t: 'next' });
    expect(s.nav()).toEqual({ slide: 1, step: 0 });
  });
});

describe('session sync', () => {
  it('follows navigation in both directions', () => {
    const { a, b } = peers();
    a.go({ t: 'goto', slide: 3 });
    expect(b.nav()).toEqual({ slide: 3, step: 0 });
    b.go({ t: 'prev' });
    expect(a.nav()).toEqual({ slide: 2, step: 0 });
  });
  it('lets the later writer win a concurrent move', () => {
    const { a, b, ta, tb, clock } = peers();
    ta.drop = tb.drop = true;
    a.go({ t: 'goto', slide: 1 });
    b.go({ t: 'goto', slide: 4 });
    b.go({ t: 'goto', slide: 3 });
    ta.drop = tb.drop = false;
    a.go({ t: 'next' });
    clock.advance(DEFAULTS.heartbeatMs);
    expect(b.nav().slide).toBe(a.nav().slide);
    expect(JSON.stringify(a.state())).toBe(JSON.stringify(b.state()));
  });
  it('catches up a late page with hello and a state snapshot', () => {
    const clock = fakeClock();
    const [ta, tb] = transportPair();
    const a = createSession({
      deckId: D,
      id: 'aaa',
      limits,
      clock,
      transports: [ta],
      draw: createDrawOps,
    });
    ta.drop = true;
    a.go({ t: 'goto', slide: 2 });
    a.addStroke(2, 'pen', 1, [0.1, 0.1, 0.9, 0.9]);
    ta.drop = false;
    const late = createSession({ deckId: D, id: 'ccc', limits, clock, transports: [tb] });
    expect(late.nav().slide).toBe(2);
    expect(Object.keys(late.state().strokes)).toHaveLength(1);
  });
  it('syncs strokes, marks, undo, erase and clear', () => {
    const { a, b } = peers();
    a.addStroke(0, 'pen', 0, [0.1, 0.5, 0.9, 0.5]);
    a.addStroke(0, 'highlighter', 1, [0.1, 0.1, 0.9, 0.1]);
    a.addMark(0, { kind: 'pin', a: [0.5, 0.5], b: [0.5, 0.5] });
    expect(Object.keys(b.state().strokes)).toHaveLength(2);
    expect(Object.keys(b.state().marks)).toHaveLength(1);
    expect(b.erase(0, 0.5, 0.5)).toBe(1);
    expect(a.undo(0)).toBe(true);
    expect(a.undo(1)).toBe(false);
    a.clear(0);
    expect(Object.values(b.state().clears)[0]).toBeGreaterThan(0);
  });
  it('shares blackout and timer, and resets the slide clock', () => {
    const { a, b, clock } = peers();
    a.blackout('black');
    expect(b.state().blackout.v).toBe('black');
    a.blackout('black');
    expect(b.state().blackout.v).toBe('none');
    expect(a.state().timer.v.running).toBe(false);
    b.timer('toggle');
    expect(a.state().timer.v.running).toBe(true);
    clock.advance(5000);
    b.timer('toggle');
    expect(a.state().timer.v).toMatchObject({ running: false, baseMs: 5000 });
    a.timer('reset');
    expect(b.state().timer.v).toMatchObject({ running: false, baseMs: 0 });
    expect(b.state().nav.v.tEl).toBe(0);
  });
  it('starts the timer on the first step forward only, and never for a restore', () => {
    const { a, b, clock } = peers();
    a.go({ t: 'goto', slide: 1 }, { keepTimer: true });
    expect(b.state().timer.v.running).toBe(false);
    a.go({ t: 'prev' });
    expect(b.state().timer.v.running).toBe(false);
    clock.advance(1000);
    a.go({ t: 'next' });
    expect(b.state().timer.v.running).toBe(true);
    expect(b.state().nav.v.tEl).toBe(0);
    clock.advance(4000);
    b.go({ t: 'goto', slide: 2 });
    expect(a.state().nav.v.tEl).toBe(4000);
    b.timer('toggle');
    a.go({ t: 'next' });
    expect(b.state().timer.v.running).toBe(false);
  });
  it('emits pointer and live events without touching state', () => {
    const { a, b } = peers();
    const got: string[] = [];
    b.on((e) => got.push(e.t));
    a.pointer(true, 0.2, 0.3, 1);
    a.live(1, 'pen', 0, [0.1, 0.1]);
    expect(got).toEqual(['ptr', 'live']);
  });
  it('respects stroke caps and build limits', () => {
    const { a } = peers();
    for (let i = 0; i < DEFAULTS.maxStrokesPerSlide + 5; i++)
      a.addStroke(0, 'pen', 0, [0, 0, 1, 1]);
    expect(Object.keys(a.state().strokes)).toHaveLength(DEFAULTS.maxStrokesPerSlide);
    a.go({ t: 'goto', slide: 1 });
    a.go({ t: 'next' });
    a.go({ t: 'next' });
    a.go({ t: 'next' });
    expect(a.nav()).toEqual({ slide: 2, step: 0 });
  });
  it('ships live strokes as deltas and rebuilds them on the other side', () => {
    const { a, b } = peers();
    const seen: number[][] = [];
    b.on((e) => e.t === 'live' && seen.push([...e.pts]));
    a.live(0, 'pen', 0, [0.1, 0.1]);
    a.live(0, 'pen', 0, [0.1, 0.1, 0.2, 0.2, 0.3, 0.3]);
    a.live(0, 'pen', 0, []);
    expect(seen).toEqual([[0.1, 0.1], [0.1, 0.1, 0.2, 0.2, 0.3, 0.3], []]);
  });
  it('drops a live stroke that has a gap and waits for the committed stroke', () => {
    const { a, b, ta, tb } = peers();
    const seen: number[][] = [];
    b.on((e) => e.t === 'live' && seen.push([...e.pts]));
    a.live(0, 'pen', 0, [0.1, 0.1]);
    ta.drop = tb.drop = true;
    a.live(0, 'pen', 0, [0.1, 0.1, 0.2, 0.2]);
    ta.drop = tb.drop = false;
    a.live(0, 'pen', 0, [0.1, 0.1, 0.2, 0.2, 0.3, 0.3]);
    expect(seen).toEqual([[0.1, 0.1], []]);
  });
  it('redoes an undone stroke and mark, and drops redo after new drawing', () => {
    const { a, b } = peers();
    a.addStroke(0, 'pen', 0, [0.1, 0.5, 0.9, 0.5]);
    a.addMark(0, { kind: 'pin', a: [0.5, 0.5], b: [0.5, 0.5] });
    expect(a.undo(0)).toBe(true);
    expect(a.undo(0)).toBe(true);
    expect(a.redo(0)).toBe(true);
    expect(a.redo(0)).toBe(true);
    expect(a.redo(0)).toBe(false);
    const visible = (s: typeof a) =>
      Object.keys(s.state().strokes).length + Object.keys(s.state().marks).length;
    expect(visible(b)).toBe(4);
    a.undo(0);
    a.addStroke(0, 'pen', 1, [0, 0, 1, 1]);
    expect(a.redo(0)).toBe(false);
  });
});
