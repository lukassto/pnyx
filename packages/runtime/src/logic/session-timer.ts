// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { ControlCtx } from './session-control';
import type { Session } from './session-types';
import { pauseTimer, resetTimer, resumeTimer } from './timer';

type TimerOps = Pick<Session, 'timer' | 'clear'>;

/** The speaker's timer buttons and the clear of one slide's drawings. */
export function createTimerOps(c: Pick<ControlCtx, 'state' | 'write' | 'now'>): TimerOps {
  return {
    timer: (op) => {
      c.write((e) => {
        const t = c.state().timer.v;
        const now = c.now();
        const next =
          op === 'reset' ? resetTimer(now) : t.running ? pauseTimer(t, now) : resumeTimer(t, now);
        return { ...e, k: 'timer', timer: next };
      });
      if (op === 'reset')
        c.write((e) => ({
          ...e,
          k: 'nav',
          slide: c.state().nav.v.slide,
          step: c.state().nav.v.step,
          tEl: 0,
        }));
    },
    clear: (slide) => void c.write((e) => ({ ...e, k: 'clear', slide })),
  };
}
