// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/**
 * The transitions between slides. Each is a fixed set of keyframes in the runtime stylesheet, so
 * a deck only names one. `morph` lets elements with the same `morph` id fly between two slides.
 */
export const TRANSITIONS = [
  'fade',
  'slide',
  'rise',
  'zoom',
  'wipe',
  'iris',
  'diag',
  'scan',
  'flip',
  'glitch',
  'morph',
  'none',
] as const;

/** The transitions a slide may name: the deck's, plus the slides in one fixed direction. */
export const SLIDE_TRANSITIONS = [
  ...TRANSITIONS,
  'slide-left',
  'slide-right',
  'slide-up',
  'slide-down',
] as const;
