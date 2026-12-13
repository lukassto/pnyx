// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ENV_BANNER, ENV_TERM, LOOK_BANNER, LOOK_TERM } from './generated';

/** The banner of `pnyx`, `pnyx new` and `pnyx init`. Timings in ms, gradient stops as hex. */
export const BANNER_DEFAULTS = {
  /** The record of the last banner in the user state folder: the terminal session and the time. */
  sessionFile: ENV_BANNER.sessionFile,
  sessionIdleMs: ENV_BANNER.sessionIdleMin * 60_000,
  margin: 2,
  gap: 3,
  stepMs: ENV_BANNER.stepMs,
  revealMs: ENV_BANNER.revealMs,
  /** Width of the white highlight that runs over the mark during the reveal, in columns. */
  bandCols: 3,
  highlight: 0.8,
  gradient: LOOK_BANNER.gradient,
  /** Hand-picked mint ramp for 256 colours, which avoids the hue jumps of cube snapping. */
  ramp256: LOOK_BANNER.ramp256,
  i16: { ...LOOK_BANNER.i16, brightFrom: 0.66 },
} as const;

/** Terminal styling and timing: the mint accent, amber for warnings, red for errors, the spinner. */
export const TERM_DEFAULTS = {
  mint: LOOK_TERM.mint,
  warn: LOOK_TERM.warn,
  error: LOOK_TERM.error,
  spinnerMs: ENV_TERM.spinnerMs,
  spinnerDelayMs: ENV_TERM.spinnerDelayMs,
  /** Narrower than this many columns the compact layouts are used. */
  compactColumns: 62,
  /** Lines of the widest block: wider terminals still get blocks of this width, so lines stay readable. */
  maxCols: 100,
  /** Problems shown in full after a command, the rest are counted with a hint to `pnyx lint`. */
  maxProblems: 3,
  /** Above this many milliseconds a result line shows its run time. */
  showElapsedFromMs: 100,
} as const;
