// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Envelope } from './session-ephemeral';
import { navReduce, type NavLimits } from './nav';
import type { Message } from './protocol';
import type { Session } from './session-types';
import type { SyncState } from './state';
import { elapsedMs, resumeTimer, timerStarted } from './timer';

/** Ports of the control operations. */
export interface ControlCtx {
  state(): SyncState;
  write(build: (e: Envelope) => Message): Message;
  now(): number;
  limits: NavLimits;
}

type ControlOps = Pick<Session, 'go' | 'blackout' | 'demo' | 'motion'>;

/** Navigation, blackout, the demo flag and the motion pause: the writes both pages make. */
export function createControlOps(c: ControlCtx): ControlOps {
  return {
    go: (action, opts) => {
      const cur = c.state().nav.v;
      const next = navReduce(cur, action, c.limits);
      if (next.slide === cur.slide && next.step === cur.step) return;
      // The first step forward starts the timer, so a page that only loads never runs a clock.
      const forward = next.slide > cur.slide || (next.slide === cur.slide && next.step > cur.step);
      if (forward && opts?.keepTimer !== true && !timerStarted(c.state().timer.v))
        c.write((e) => ({ ...e, k: 'timer', timer: resumeTimer(c.state().timer.v, c.now()) }));
      c.write((e) => ({
        ...e,
        k: 'nav',
        slide: next.slide,
        step: next.step,
        tEl: elapsedMs(c.state().timer.v, c.now()),
      }));
    },
    blackout: (mode) =>
      void c.write((e) => ({
        ...e,
        k: 'blackout',
        mode: c.state().blackout.v === mode ? 'none' : mode,
      })),
    demo: (open) => {
      if (c.state().demo.v !== open) c.write((e) => ({ ...e, k: 'demo', open }));
    },
    motion: (paused) => {
      if (c.state().motion.v !== paused) c.write((e) => ({ ...e, k: 'motion', paused }));
    },
  };
}
