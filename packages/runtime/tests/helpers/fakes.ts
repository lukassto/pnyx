import type { ChannelLike, Transport } from '../../src/logic/transport';
import type { Clock, KeyValueStore } from '../../src/types';

export interface FakeClock extends Clock {
  advance(ms: number): void;
  t: number;
}

/** Deterministic clock: timers fire only when `advance` passes them. */
export function fakeClock(start = 1_000_000): FakeClock {
  const timers: { at: number; every: number | null; fn: () => void; dead: boolean }[] = [];
  const clock: FakeClock = {
    t: start,
    now: () => clock.t,
    every: (ms, fn) => {
      const timer = { at: clock.t + ms, every: ms, fn, dead: false };
      timers.push(timer);
      return () => (timer.dead = true);
    },
    after: (ms, fn) => {
      const timer = { at: clock.t + ms, every: null, fn, dead: false };
      timers.push(timer);
      return () => (timer.dead = true);
    },
    advance: (ms) => {
      const end = clock.t + ms;
      for (;;) {
        const next = timers.filter((x) => !x.dead && x.at <= end).sort((a, b) => a.at - b.at)[0];
        if (!next) break;
        clock.t = next.at;
        if (next.every === null) next.dead = true;
        else next.at += next.every;
        next.fn();
      }
      clock.t = end;
    },
  };
  return clock;
}

/** Two or more transports wired together; messages arrive synchronously unless `drop` is set. */
export function transportPair(
  name: Transport['name'] = 'broadcast',
): [Transport & { drop: boolean }, Transport & { drop: boolean }] {
  const make = (): Transport & { drop: boolean; peer?: { cb?: (t: string) => void } } => {
    let cb: ((t: string) => void) | undefined;
    const self = {
      name,
      drop: false,
      peer: undefined as { cb?: (t: string) => void } | undefined,
      send: (text: string) => {
        if (!self.drop) self.peer?.cb?.(text);
      },
      subscribe: (fn: (t: string) => void) => {
        cb = fn;
        (self as { cbRef?: unknown }).cbRef = fn;
      },
      close: () => undefined,
      get cb() {
        return cb;
      },
    };
    return self as never;
  };
  const a = make();
  const b = make();
  (a as { peer?: unknown }).peer = b;
  (b as { peer?: unknown }).peer = a;
  return [a, b];
}

export class FakeChannel implements ChannelLike {
  static hubs = new Map<string, Set<FakeChannel>>();
  onmessage: ((e: { data: unknown }) => void) | null = null;
  constructor(readonly name: string) {
    const set = FakeChannel.hubs.get(name) ?? new Set();
    set.add(this);
    FakeChannel.hubs.set(name, set);
  }
  postMessage(data: unknown): void {
    for (const c of FakeChannel.hubs.get(this.name) ?? []) if (c !== this) c.onmessage?.({ data });
  }
  close(): void {
    FakeChannel.hubs.get(this.name)?.delete(this);
  }
}

export function memoryStorage(): KeyValueStore & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}
