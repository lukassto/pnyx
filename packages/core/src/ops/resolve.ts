// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { errorIssue } from '../issues/make';
import type { Issue } from '../issues/types';
import { fail, ok } from '../result';
import type { Result } from '../result';
import type { Slide } from '../schema/slide';
import type { Position, Target } from './schema';

const MAX_LISTED_IDS = 20;

/** Index of the addressed slide. A string is an id, a number is a 1-based slide number. */
export function resolveTarget(
  slides: readonly Slide[],
  target: Target,
  path: string,
): Result<number, Issue> {
  const index =
    typeof target === 'number' ? target - 1 : slides.findIndex((slide) => slide.id === target);
  if (index >= 0 && index < slides.length) return ok(index);
  const ids = slides
    .slice(0, MAX_LISTED_IDS)
    .map((slide) => slide.id)
    .join(', ');
  return fail(errorIssue('E_OP_TARGET_NOT_FOUND', { target, ids, count: slides.length }, { path }));
}

/**
 * Index at which a slide ends up. For an insertion `count` is the deck size and the position may
 * be one past the end; for a move `count` is the size without the moved slide.
 */
export function resolvePosition(
  slides: readonly Slide[],
  position: Position | undefined,
  count: number,
  path: string,
): Result<number, Issue> {
  if (position === undefined) return ok(count);
  if (typeof position === 'number') {
    if (position >= 1 && position <= count + 1) return ok(position - 1);
    return fail(errorIssue('E_OP_POSITION_INVALID', { position, count, max: count + 1 }, { path }));
  }
  const anchor = 'after' in position ? position.after : position.before;
  const found = resolveTarget(slides, anchor, path);
  if (!found.ok) return found;
  return ok('after' in position ? found.value + 1 : found.value);
}

/** The slide at an index that was already checked. A miss is a bug, so it throws. */
export function slideAt(slides: readonly Slide[], index: number): Slide {
  const slide = slides[index];
  if (slide === undefined) throw new RangeError(`no slide at index ${index}`);
  return slide;
}
