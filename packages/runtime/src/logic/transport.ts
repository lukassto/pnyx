// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type { KeyValueStore } from '../types';

/** A way to move encoded messages between the deck page and the notes page. */
export interface Transport {
  readonly name: 'broadcast' | 'storage' | 'server';
  send(text: string): void;
  subscribe(cb: (text: string) => void): void;
  close(): void;
}

/** The part of BroadcastChannel the runtime uses. */
export interface ChannelLike {
  postMessage(data: unknown): void;
  onmessage: ((e: { data: unknown }) => void) | null;
  close(): void;
}

/** The browser channels a page may offer; each is optional. */
export interface TransportDeps {
  readonly channel?: ((name: string) => ChannelLike) | undefined;
  readonly storage?: KeyValueStore | null | undefined;
  /** Subscribe to `storage` events, returns an unsubscribe function. */
  readonly onStorage?:
    ((cb: (key: string | null, value: string | null) => void) => () => void) | undefined;
}

export const channelName = (deckId: string): string => `${DEFAULTS.channelPrefix}:${deckId}`;
export const storageKey = (deckId: string): string => `${DEFAULTS.storagePrefix}:${deckId}:state`;

function broadcastTransport(make: (name: string) => ChannelLike, deckId: string): Transport {
  const ch = make(channelName(deckId));
  return {
    name: 'broadcast',
    send: (text) => ch.postMessage(text),
    subscribe: (cb) => {
      ch.onmessage = (e) => {
        if (typeof e.data === 'string') cb(e.data);
      };
    },
    close: () => ch.close(),
  };
}

function storageTransport(
  deps: Required<Pick<TransportDeps, 'storage' | 'onStorage'>>,
  deckId: string,
): Transport {
  const key = storageKey(deckId);
  let off: (() => void) | null = null;
  return {
    name: 'storage',
    send: (text) => deps.storage?.setItem(key, text),
    subscribe: (cb) => {
      off =
        deps.onStorage?.((k, v) => {
          if (k === key && v !== null) cb(v);
        }) ?? null;
    },
    close: () => off?.(),
  };
}

/**
 * Build every transport the environment supports. Both are used at the same time: on file://
 * pages BroadcastChannel is not delivered in every browser, and `storage` events are not
 * delivered in private windows of some browsers, so redundancy beats guessing. Duplicates are
 * dropped by the link. A transport that throws on creation is skipped.
 */
export function selectTransports(deps: TransportDeps, deckId: string): Transport[] {
  const out: Transport[] = [];
  const attempts: (() => Transport | null)[] = [
    () => (deps.channel ? broadcastTransport(deps.channel, deckId) : null),
    () =>
      deps.storage && deps.onStorage
        ? storageTransport({ storage: deps.storage, onStorage: deps.onStorage }, deckId)
        : null,
  ];
  for (const attempt of attempts) {
    try {
      const t = attempt();
      if (t) out.push(t);
    } catch {
      // The transport is unavailable here, for example an opaque origin. Skip it.
    }
  }
  return out;
}

/** Send on a transport, treating a failure (quota, closed channel) as "not delivered". */
export function safeSend(t: Transport, text: string): boolean {
  try {
    t.send(text);
    return true;
  } catch {
    return false;
  }
}
