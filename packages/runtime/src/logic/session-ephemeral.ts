// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type { Message } from './protocol';
import type { Session } from './session-types';

/** The fields every message starts with. */
export interface Envelope {
  v: 1;
  d: string;
  id: string;
  n: number;
  l: number;
}

type EphemeralOps = Pick<Session, 'pointer' | 'cursor' | 'look' | 'draft' | 'live'>;

/** Messages that are sent once and never stored: pointer, cursor, look, draft and live strokes. */
export function createEphemeralOps(send: (build: (e: Envelope) => Message) => void): EphemeralOps {
  let liveSent = 0;
  return {
    pointer: (on, x, y, slide) => send((e) => ({ ...e, k: 'ptr', on, x, y, slide })),
    cursor: (on, x, y, slide) => send((e) => ({ ...e, k: 'cur', on, x, y, slide })),
    look: (look) => send((e) => ({ ...e, k: 'look', look })),
    draft: (on, kind, slide, a, b) =>
      send((e) => ({ ...e, k: 'draft', on, kind, slide, x: a[0], y: a[1], x2: b[0], y2: b[1] })),
    live: (slide, tool, color, pts) => {
      if (pts.length > DEFAULTS.maxStrokePoints * 2) return;
      if (pts.length < liveSent) liveSent = 0;
      const at = pts.length === 0 ? 0 : liveSent / 2;
      const delta = pts.slice(liveSent);
      liveSent = pts.length;
      send((e) => ({ ...e, k: 'live', slide, tool, color, at, pts: delta }));
    },
  };
}
