// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Message } from './protocol';
import type { Replica } from './session-replica';
import type { SessionEvent } from './session-types';

type Remote = Extract<Message, { k: 'ptr' | 'cur' | 'look' | 'draft' }>;

/** Whether a message only becomes a page event and never changes the shared state. */
export function isEphemeral(msg: Message): msg is Remote {
  return msg.k === 'ptr' || msg.k === 'cur' || msg.k === 'look' || msg.k === 'draft';
}

/** The page event for a pointer, cursor, look or draft message. */
export function remoteEvent(msg: Remote): SessionEvent {
  switch (msg.k) {
    case 'ptr':
    case 'cur':
      return { t: msg.k, on: msg.on, x: msg.x, y: msg.y, slide: msg.slide };
    case 'look':
      return { t: 'look', look: msg.look };
    case 'draft':
      return {
        t: 'draft',
        on: msg.on,
        kind: msg.kind,
        slide: msg.slide,
        a: [msg.x, msg.y],
        b: [msg.x2, msg.y2],
      };
  }
}

type Live = Extract<Message, { k: 'live' }>;

/**
 * Joins the point deltas of a live stroke. The sender ships only new points, so a gap means a
 * lost message: the buffer is dropped and the committed stroke is awaited instead of drawing a
 * broken line.
 */
export function createLiveAssembler(): (msg: Live) => SessionEvent {
  const buffers = new Map<string, number[]>();
  return (msg) => {
    const have = buffers.get(msg.id) ?? [];
    const whole =
      msg.at === 0 ? [...msg.pts] : have.length === msg.at * 2 ? [...have, ...msg.pts] : null;
    if (whole === null || whole.length === 0) buffers.delete(msg.id);
    else buffers.set(msg.id, whole);
    return { t: 'live', slide: msg.slide, tool: msg.tool, color: msg.color, pts: whole ?? [] };
  };
}

interface RouterPorts {
  readonly replica: Replica;
  readonly reply: (msg: Message) => void;
  readonly emit: (event: SessionEvent) => void;
}

/** Sends each received message to its place: a reply, a page event or the merge into the state. */
export function createRouter(ports: RouterPorts): (msg: Message) => void {
  const { replica, reply, emit } = ports;
  const assembleLive = createLiveAssembler();
  return (msg) => {
    replica.witness(msg);
    if (msg.k === 'hello') return reply(replica.reply());
    if (isEphemeral(msg)) return emit(remoteEvent(msg));
    if (msg.k === 'live') return emit(assembleLive(msg));
    if (msg.k === 'beat') {
      if (!replica.agrees(msg.fp)) reply(replica.reply());
      return;
    }
    replica.merge(msg);
  };
}
