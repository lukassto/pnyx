// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type { Clock } from '../types';
import type { Transport } from '../logic/transport';

/** The part of `EventSource` this transport uses, so tests can pass a fake. */
export interface SourceLike {
  onopen: (() => void) | null;
  onerror: (() => void) | null;
  addEventListener(type: 'message', fn: (e: { data: unknown }) => void): void;
  close(): void;
}

/** Ports of the server transport: event stream, POST, clock and randomness. */
export interface ServerTransportDeps {
  /** Opens the event stream of the server. The URL carries the token, `EventSource` has no headers. */
  readonly open: (url: string) => SourceLike;
  /** Sends one command. Resolves false when the server did not accept it. */
  readonly post: (url: string, body: string, token: string) => Promise<boolean>;
  readonly clock: Clock;
  readonly random: () => number;
  readonly token: string;
  readonly onState?: ((state: 'open' | 'retry' | 'closed') => void) | undefined;
}

const { server } = DEFAULTS;

/** Delay before the next try: doubling from the base up to the cap, with jitter so pages do not stampede. */
export function backoffMs(attempt: number, random: number): number {
  const raw = Math.min(server.maxBackoffMs, server.baseBackoffMs * 2 ** attempt);
  return Math.round(raw * (0.5 + random / 2));
}

/**
 * The transport of `pnyx dev` and `pnyx serve`: server-sent events in, POST out. A closed stream
 * (a restart of the server, a lost network, a refused token) is tried again with backoff, so a
 * phone that wakes up joins again without a reload. The messages are the same JSON texts as on the
 * other transports, the link validates them.
 */
export function createServerTransport(deps: ServerTransportDeps): Transport {
  const query = new URLSearchParams({ token: deps.token }).toString();
  let listener: ((text: string) => void) | null = null;
  let source: SourceLike | null = null;
  let stopRetry: (() => void) | null = null;
  let attempt = 0;
  let closed = false;

  const connect = (): void => {
    if (closed) return;
    const opened = deps.open(`${server.events}?${query}`);
    source = opened;
    opened.onopen = () => {
      attempt = 0;
      deps.onState?.('open');
    };
    opened.addEventListener('message', (e) => {
      if (typeof e.data === 'string' && e.data.length <= DEFAULTS.maxStateChars) listener?.(e.data);
    });
    opened.onerror = () => {
      opened.close();
      if (closed) return;
      deps.onState?.('retry');
      stopRetry = deps.clock.after(backoffMs(attempt++, deps.random()), connect);
    };
  };

  return {
    name: 'server',
    send: (text) => {
      void deps.post(server.command, text, deps.token).catch(() => false);
    },
    subscribe: (cb) => {
      listener = cb;
      connect();
    },
    close: () => {
      closed = true;
      stopRetry?.();
      source?.close();
      deps.onState?.('closed');
    },
  };
}
