// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type { Clock } from '../types';
import { decode, encode } from './codec';
import type { Message } from './protocol';
import { type Transport, safeSend } from './transport';

/** `offline` without a transport, `waiting` until a peer answers, `synced` after. */
export type LinkStatus = 'offline' | 'waiting' | 'synced';

/** Ports of the link: transports, clock and the callbacks. */
export interface LinkDeps {
  readonly deckId: string;
  readonly id: string;
  readonly transports: readonly Transport[];
  readonly clock: Clock;
  readonly onMessage: (msg: Message) => void;
  readonly onStatus: (status: LinkStatus) => void;
  /** Called for every heartbeat tick to build the beat message. */
  readonly beat: () => Message;
}

/** The set of transports of one session, with heartbeat and peer detection. */
export interface Link {
  send(msg: Message): void;
  /** Adds a transport after the start, for example the server one that a script brings. */
  attach(transport: Transport): void;
  status(): LinkStatus;
  close(): void;
}

/**
 * Fan-out over all transports with duplicate suppression, own-echo suppression and a heartbeat.
 * Status is `synced` while any peer message (beat or other) arrived within the miss window.
 */
export function createLink(deps: LinkDeps): Link {
  const seen = new Set<string>();
  const order: string[] = [];
  let lastPeer = -Infinity;
  const transports: Transport[] = [...deps.transports];
  let status: LinkStatus = transports.length === 0 ? 'offline' : 'waiting';

  const setStatus = (next: LinkStatus): void => {
    if (next !== status) {
      status = next;
      deps.onStatus(next);
    }
  };
  const refresh = (): void => {
    if (transports.length === 0) return void setStatus('offline');
    const window = DEFAULTS.heartbeatMs * DEFAULTS.heartbeatMisses;
    setStatus(deps.clock.now() - lastPeer <= window ? 'synced' : 'waiting');
  };
  const remember = (key: string): boolean => {
    if (seen.has(key)) return false;
    seen.add(key);
    order.push(key);
    if (order.length > DEFAULTS.seenRingSize) seen.delete(order.shift()!);
    return true;
  };
  const receive = (text: string): void => {
    const msg = decode(text, deps.deckId);
    if (msg === null || msg.id === deps.id || !remember(`${msg.id}:${msg.n}`)) return;
    lastPeer = deps.clock.now();
    refresh();
    deps.onMessage(msg);
  };
  for (const t of transports) t.subscribe(receive);

  const send = (msg: Message): void => {
    const text = encode(msg);
    if (text === null) return;
    for (const t of transports) safeSend(t, text);
  };
  const stop = deps.clock.every(DEFAULTS.heartbeatMs, () => {
    send(deps.beat());
    refresh();
  });
  return {
    send,
    attach: (transport) => {
      transports.push(transport);
      transport.subscribe(receive);
      refresh();
    },
    status: () => status,
    close: () => {
      stop();
      for (const t of transports) t.close();
    },
  };
}
