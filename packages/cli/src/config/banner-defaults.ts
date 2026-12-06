// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ENV_BANNER, LOOK_BANNER, LOOK_TERM } from './generated';

/** The logo banner of `pnyx init`, `pnyx new` and `pnyx`. Timings in ms, gradient stops as hex. */
export const BANNER_DEFAULTS = {
  /** Marker in the user state folder: present once the animated banner has been shown. */
  markerFile: ENV_BANNER.markerFile,
  margin: 2,
  gap: 3,
  minRowsForAnimation: 26,
  stepMs: ENV_BANNER.stepMs,
  totalMs: ENV_BANNER.totalMs,
  markRowMs: ENV_BANNER.markRowMs,
  nameStartMs: ENV_BANNER.nameStartMs,
  nameSweepMs: ENV_BANNER.nameSweepMs,
  nameBandCols: 9,
  nameOvershootCols: 12,
  taglineStartMs: ENV_BANNER.taglineStartMs,
  taglineTypeMs: ENV_BANNER.taglineTypeMs,
  highlight: 0.85,
  gradient: LOOK_BANNER.gradient,
  /** Hand-picked mint ramp for 256 colours, which avoids the hue jumps of cube snapping. */
  ramp256: LOOK_BANNER.ramp256,
  i16: { ...LOOK_BANNER.i16, brightFrom: 0.66 },
  cursor: { hide: '\u001b[?25l', show: '\u001b[?25h' },
  sync: { begin: '\u001b[?2026h', end: '\u001b[?2026l' },
  clearLine: '\u001b[K',
  moveUp: (n: number): string => `\u001b[${n}A`,
} as const;

/** Terminal styling: the mint accent, amber for validation messages only, and their 256 and 16 colour stand-ins. */
export const TERM_DEFAULTS = {
  mint: LOOK_TERM.mint,
  warn: LOOK_TERM.warn,
  /** Narrower than this many columns the compact layouts are used. */
  compactColumns: 62,
} as const;
