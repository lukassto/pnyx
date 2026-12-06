// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { applyMessage, maxLamport, tick, witness } from './apply';
import type { Message } from './protocol';
import type { Envelope } from './session-ephemeral';
import { type SyncState, fingerprint, initialState } from './state';

/** Ports of a replica: where messages go and who hears about changes. */
export interface ReplicaPorts {
  readonly deckId: string;
  readonly id: string;
  readonly startedAt: number;
  /** Puts a message on every transport. */
  readonly send: (msg: Message) => void;
  /** Tells the page the shared state changed. */
  readonly changed: () => void;
}

/** The merge side of a session, without links or events. */
export interface Replica {
  state(): SyncState;
  /** The full state as a message, answering a `hello` or a heartbeat that disagrees. */
  reply(): Message;
  hello(): Message;
  heartbeat(): Message;
  /** Local write: tick, apply, broadcast. `build` receives the message envelope. */
  write(build: (e: Envelope) => Message): Message;
  /** Sends a message that is never stored. */
  sendEphemeral(build: (e: Envelope) => Message): void;
  /** A fresh id that no other page can produce. */
  nid(): string;
  /** Takes in the clock of a received message. */
  witness(msg: Message): void;
  /** Merges a received message and reports the change to the page when the state moved. */
  merge(msg: Message): void;
  /** Whether the peer's fingerprint matches ours. */
  agrees(fp: string): boolean;
  /** Replaces the state with a received `state` message. */
  adopt(msg: Extract<Message, { k: 'state' }>): void;
}

/** The replicated state of one page: its logical clock, message numbering and merge rules. */
export function createReplica(ports: ReplicaPorts): Replica {
  const { deckId, id } = ports;
  let state = initialState(ports.startedAt);
  let lamport = 0;
  let seq = 0;
  let counter = 0;
  const envelope = (l: number): Envelope => ({ v: 1, d: deckId, id, n: seq++, l });
  const replica: Replica = {
    state: () => state,
    reply: () => ({ ...envelope(lamport), k: 'state', state }),
    hello: () => ({ ...envelope(lamport), k: 'hello' }),
    heartbeat: () => ({ ...envelope(lamport), k: 'beat', fp: fingerprint(state) }),
    write: (build) => {
      lamport = tick(lamport);
      const msg = build(envelope(lamport));
      state = applyMessage(state, msg);
      ports.send(msg);
      ports.changed();
      return msg;
    },
    sendEphemeral: (build) => ports.send(build(envelope(lamport))),
    nid: () => `${id}-${(counter++).toString(36)}`,
    witness: (msg) => {
      lamport = witness(lamport, msg.k === 'state' ? maxLamport(msg.state) : msg.l);
    },
    merge: (msg) => {
      const next = applyMessage(state, msg);
      if (next === state) return;
      state = next;
      ports.changed();
    },
    agrees: (fp) => fp === fingerprint(state),
    adopt: (msg) => {
      lamport = witness(lamport, maxLamport(msg.state));
      state = applyMessage(state, msg);
      ports.changed();
    },
  };
  return replica;
}
