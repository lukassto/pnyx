// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Clock } from '../types';

/** What moves the light of one `drive: auto` flow. */
export interface FlowOptions {
  /** Number of steps, at least one. */
  readonly count: number;
  /** Milliseconds each step stays lit. */
  readonly interval: number;
  /** `loop` starts over after the last step, `once` stays on it. */
  readonly repeat: 'once' | 'loop';
}

/** Why the light holds still. Any reason holds it, and it moves on once all are gone. */
type PauseReason = 'timer' | 'hidden';

/** A running light. `stop` puts it out; start a new one to begin at step 1 again. */
export interface FlowTicker {
  pause(why: PauseReason, on: boolean): void;
  stop(): void;
}

/**
 * The light of a self-advancing flow, free of the DOM so a fake clock drives it. It lights step 1
 * at once, moves one step per interval, holds the time left of a step while paused and resumes
 * with exactly that rest. `set(0)` means no step is lit.
 */
export function startFlowTicker(
  clock: Pick<Clock, 'now' | 'after'>,
  opts: FlowOptions,
  set: (step: number) => void,
): FlowTicker {
  const count = Math.max(1, Math.floor(opts.count));
  const reasons = new Set<PauseReason>();
  let step = 1;
  let left = opts.interval;
  let since = clock.now();
  let cancel: (() => void) | null = null;
  let done = false;

  const schedule = (): void => {
    if (done || reasons.size > 0) return;
    since = clock.now();
    cancel = clock.after(left, advance);
  };
  function advance(): void {
    cancel = null;
    left = opts.interval;
    if (step < count) step += 1;
    else if (opts.repeat === 'loop') step = 1;
    else {
      done = true;
      return;
    }
    set(step);
    schedule();
  }

  set(step);
  schedule();
  return {
    pause: (why, on) => {
      const was = reasons.size > 0;
      if (on) reasons.add(why);
      else reasons.delete(why);
      const now = reasons.size > 0;
      if (!was && now && cancel !== null) {
        cancel();
        cancel = null;
        left = Math.max(0, left - (clock.now() - since));
      } else if (was && !now) schedule();
    },
    stop: () => {
      cancel?.();
      cancel = null;
      done = true;
      set(0);
    },
  };
}
