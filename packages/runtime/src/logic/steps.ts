// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { TbSlide } from '../types';

/**
 * Build steps per slide. The build-time value in the data wins, so sync and print know the
 * count before any slide is mounted. Decks without it fall back to counting `data-build`.
 */
export function stepsOf(
  slides: readonly Pick<TbSlide, 'steps'>[],
  counted: (index: number) => number,
): number[] {
  return slides.map((s, i) =>
    Number.isInteger(s.steps) && (s.steps ?? 0) >= 0 ? (s.steps ?? 0) : counted(i),
  );
}
