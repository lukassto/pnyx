// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import {
  ENV_PRESENT_GOTO_TIMEOUT_MS,
  ENV_PRESENT_LONG_PRESS_MS,
  ENV_PRESENT_RESTORE_TOAST_DELAY_MS,
  ENV_PRESENT_RESTORE_TOAST_MS,
} from './generated';

/** Tunables of the presenter features, kept apart from `DEFAULTS` so the sync script stays small. */
export const PRESENT = {
  /** Typing a slide number: the digits are dropped after this long without a key. */
  gotoTimeoutMs: ENV_PRESENT_GOTO_TIMEOUT_MS,
  /** Click to advance: the left share of the width goes back. */
  clickBackShare: 1 / 3,
  /** A click that moves further than this is a drag, not a click. */
  clickDragPx: 6,
  /** The resume toast waits for a speaker page to answer, and stays long enough to be used. */
  restoreToastDelayMs: ENV_PRESENT_RESTORE_TOAST_DELAY_MS,
  restoreToastMs: ENV_PRESENT_RESTORE_TOAST_MS,
  /** Holding a finger on a mark this long deletes it (with undo). */
  longPressMs: ENV_PRESENT_LONG_PRESS_MS,
  /** Width of a slide thumbnail in the slides list. */
  slidesThumbPx: 150,
  /** Height under each overview thumbnail that holds its number and title. */
  overviewCaptionPx: 28,
  /** The notes size the help suggests for reading at a lectern. */
  lecternPx: 40,
} as const;
