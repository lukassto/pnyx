// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type { Clock } from '../types';

/** A rate limiter that always delivers the newest call. */
export interface Throttle<A extends unknown[]> {
  /** Send now when due, else keep the newest call and send it when the interval ends. */
  push(...args: A): void;
  /** Drop what waits and forget the last send, so the next push goes out at once. */
  reset(): void;
}

/**
 * Rate limit with a trailing send: the last sample of a quick movement is never lost, so the
 * arrow and the growing box end where the mouse ended.
 */
export function createThrottle<A extends unknown[]>(
  clock: Clock,
  send: (...args: A) => void,
  ms = DEFAULTS.arrow.throttleMs,
): Throttle<A> {
  let last: number | null = null;
  let waiting: (() => void) | null = null;
  const reset = (): void => {
    waiting?.();
    waiting = null;
    last = null;
  };
  return {
    reset,
    push: (...args) => {
      const now = clock.now();
      if (last === null || now - last >= ms) {
        waiting?.();
        waiting = null;
        last = now;
        return send(...args);
      }
      waiting?.();
      waiting = clock.after(ms - (now - last), () => {
        waiting = null;
        last = clock.now();
        send(...args);
      });
    },
  };
}

export interface Point {
  readonly x: number;
  readonly y: number;
}

/**
 * One frame of easing towards the newest sample. The factor depends on the frame time, not on the
 * frame count, so the arrow moves the same on 60 and 144 Hz screens and between 30 Hz samples it
 * glides instead of jumping. Close enough counts as arrived, which ends the frame loop.
 */
export function easeStep(cur: Point, target: Point, dtMs: number): { at: Point; settled: boolean } {
  const { easeMs, settleDist } = DEFAULTS.arrow;
  const k = 1 - Math.exp(-Math.max(dtMs, 0) / easeMs);
  const at = { x: cur.x + (target.x - cur.x) * k, y: cur.y + (target.y - cur.y) * k };
  return Math.hypot(target.x - at.x, target.y - at.y) <= settleDist
    ? { at: target, settled: true }
    : { at, settled: false };
}
