// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { decode, encode } from './codec';
import { type Link, createLink } from './link';
import { createReplica } from './session-replica';
import { createControlOps } from './session-control';
import { createRouter } from './session-incoming';
import type { PageSession, Session, SessionDeps, SessionEvent } from './session-types';

/** One page's replicated state, its links to other pages, and the operations on both. */
export function createSession(
  deps: SessionDeps & { readonly draw: NonNullable<SessionDeps['draw']> },
): Session;
export function createSession(deps: SessionDeps): PageSession;
export function createSession(deps: SessionDeps): PageSession {
  const { clock, deckId } = deps;
  const names: string[] = deps.transports.map((t) => t.name);
  const listeners = new Set<(e: SessionEvent) => void>();
  const emit = (e: SessionEvent): void => listeners.forEach((fn) => fn(e));
  const replica = createReplica({
    deckId,
    id: deps.id,
    startedAt: clock.now(),
    send: (msg) => link.send(msg),
    changed: () => emit({ t: 'state' }),
  });
  const link: Link = createLink({
    deckId,
    id: deps.id,
    transports: deps.transports,
    clock,
    beat: replica.heartbeat,
    onStatus: (status) => emit({ t: 'status', status }),
    onMessage: (msg) => route(msg),
  });
  const route = createRouter({ replica, reply: (msg) => link.send(msg), emit });
  const { state, write, nid } = replica;
  const now = (): number => clock.now();
  const speaker = deps.draw?.({
    state,
    write,
    nid,
    now,
    sendEphemeral: replica.sendEphemeral,
  });
  const control = createControlOps({ state, write, now, limits: deps.limits });
  link.send(replica.hello());
  return {
    state,
    nav: () => ({ slide: state().nav.v.slide, step: state().nav.v.step }),
    status: () => link.status(),
    ...control,
    ...speaker,
    snapshot: () => encode(replica.reply()),
    adopt: (text) => {
      const msg = decode(text, deckId);
      if (msg?.k !== 'state') return false;
      replica.adopt(msg);
      return true;
    },
    reconnect: () => {
      link.send(replica.hello());
      link.send(replica.reply());
    },
    attach: (transport) => {
      names.push(transport.name);
      link.attach(transport);
      link.send(replica.hello());
    },
    transports: () => names,
    on: (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    close: () => link.close(),
  };
}
