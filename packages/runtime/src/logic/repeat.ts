// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';

export interface RepeatState {
  readonly n: number;
  readonly last: number;
}

/** Interval before the nth repeat fires: starts slow, shrinks geometrically, never below the floor. */
export const repeatInterval = (n: number): number =>
  Math.max(DEFAULTS.repeat.minMs, Math.round(DEFAULTS.repeat.startMs * DEFAULTS.repeat.ratio ** n));

/**
 * Gate for held keys. A fresh key press always fires. Auto-repeat events fire only after the
 * current interval, which gets shorter with every accepted repeat (1000 ms down to 150 ms).
 */
export function gateRepeat(
  state: RepeatState,
  isRepeat: boolean,
  now: number,
  accelerate = true,
): { fire: boolean; state: RepeatState } {
  if (!isRepeat) return { fire: true, state: { n: 0, last: now } };
  // Without acceleration a held key repeats at one steady, slow pace.
  const wait = accelerate ? repeatInterval(state.n) : DEFAULTS.repeat.steadyMs;
  if (now - state.last < wait) return { fire: false, state };
  return { fire: true, state: { n: state.n + 1, last: now } };
}
