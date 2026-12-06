// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { ChannelLike, TransportDeps } from '../logic/transport';
import type { Clock, KeyValueStore } from '../types';

/** The window as the runtime uses it, so tests can replace it. */
export type Win = Window & typeof globalThis;

/** Everything the DOM glue needs from the outside, so tests can pass fakes. */
export interface Env {
  readonly win: Win;
  readonly doc: Document;
  readonly clock: Clock;
  readonly storage: KeyValueStore | null;
  readonly randomId: () => string;
  /** Same-origin requests of the dev editing client. Absent in tests that do not need it. */
  readonly http?: (url: string, init?: RequestInit) => Promise<Response>;
}

/** The clock of a window: real time and real timers. */
export function systemClock(win: Win): Clock {
  return {
    now: () => Date.now(),
    every: (ms, fn) => {
      const h = win.setInterval(fn, ms);
      return () => win.clearInterval(h);
    },
    after: (ms, fn) => {
      const h = win.setTimeout(fn, ms);
      return () => win.clearTimeout(h);
    },
  };
}

/** localStorage can throw on access (blocked cookies, sandboxed frames), so every use is guarded. */
export function safeStorage(win: Win): KeyValueStore | null {
  try {
    const s = win.localStorage;
    s.getItem('pnyx:probe');
    return s;
  } catch {
    return null;
  }
}

/** The browser environment of a window. The one place that touches real time, storage, fetch and randomness. */
export function realEnv(win: Win): Env {
  return {
    win,
    doc: win.document,
    clock: systemClock(win),
    storage: safeStorage(win),
    http: win.fetch.bind(win),
    randomId: () => {
      const bytes = new Uint8Array(6);
      win.crypto.getRandomValues(bytes);
      return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    },
  };
}

/** The browser channels the sync transports need, where the window offers them. */
export function transportDeps(env: Env): TransportDeps {
  const { win } = env;
  const Ctor = (win as { BroadcastChannel?: new (name: string) => ChannelLike }).BroadcastChannel;
  return {
    channel: typeof Ctor === 'function' ? (name) => new Ctor(name) : undefined,
    storage: env.storage,
    onStorage: (cb) => {
      const fn = (e: StorageEvent): void => cb(e.key, e.newValue);
      win.addEventListener('storage', fn);
      return () => win.removeEventListener('storage', fn);
    },
  };
}

/** Reads a stored value; blocked storage reads as missing. */
export function readStore(env: Env, key: string): string | null {
  try {
    return env.storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

/** Stores a value; blocked or full storage is ignored. */
export function writeStore(env: Env, key: string, value: string): void {
  try {
    env.storage?.setItem(key, value);
  } catch {
    // Storage is full or blocked: the setting is simply not remembered.
  }
}
