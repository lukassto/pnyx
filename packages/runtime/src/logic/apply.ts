// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Message } from './protocol';
import { BOOT, type SyncState, initialState, mergeState } from './state';
import { initialTimer } from './timer';

const BOTTOM: SyncState = {
  ...initialState(0),
  nav: { v: { slide: 0, step: 0, tEl: 0 }, l: -1, from: BOOT },
  blackout: { v: 'none', l: -1, from: BOOT },
  timer: { v: initialTimer(0), l: -1, from: BOOT },
  demo: { v: false, l: -1, from: BOOT },
  motion: { v: false, l: -1, from: BOOT },
};

/** Fold one validated message into the state. Ephemeral kinds (ptr, cur, draft, look, live, hello, beat) leave it alone. */
export function applyMessage(state: SyncState, msg: Message): SyncState {
  const reg = <T>(v: T) => ({ v, l: msg.l, from: msg.id });
  switch (msg.k) {
    case 'nav':
      return mergeState(state, {
        ...BOTTOM,
        nav: reg({ slide: msg.slide, step: msg.step, tEl: msg.tEl }),
      });
    case 'blackout':
      return mergeState(state, { ...BOTTOM, blackout: reg(msg.mode) });
    case 'demo':
      return mergeState(state, { ...BOTTOM, demo: reg(msg.open) });
    case 'motion':
      return mergeState(state, { ...BOTTOM, motion: reg(msg.paused) });
    case 'timer':
      return mergeState(state, { ...BOTTOM, timer: reg(msg.timer) });
    case 'stroke':
      return mergeState(state, { ...BOTTOM, strokes: { [msg.stroke.id]: msg.stroke } });
    case 'mark':
      return mergeState(state, { ...BOTTOM, marks: { [msg.mark.id]: msg.mark } });
    case 'del':
      return mergeState(state, { ...BOTTOM, dead: { [msg.target]: true } });
    case 'clear':
      return mergeState(state, { ...BOTTOM, clears: { [msg.slide]: msg.l } });
    case 'state':
      return mergeState(state, msg.state);
    default:
      return state;
  }
}

/** Lamport clock: local events tick, receipts jump past the highest value seen. */
export const tick = (clock: number): number => clock + 1;
export const witness = (clock: number, seen: number): number => Math.max(clock, seen);

/** The highest lamport value stored in a state, used to resume the clock after a snapshot. */
export function maxLamport(s: SyncState): number {
  let m = Math.max(s.nav.l, s.blackout.l, s.timer.l, s.demo.l, s.motion.l);
  for (const v of Object.values(s.strokes)) m = Math.max(m, v.l);
  for (const v of Object.values(s.marks)) m = Math.max(m, v.l);
  for (const v of Object.values(s.clears)) m = Math.max(m, v);
  return m;
}
