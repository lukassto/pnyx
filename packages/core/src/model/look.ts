// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { LOOK_KEYS } from '../schema/extend';
import type { Slide } from '../schema/slide';

/** The look of one slide after directive scoping. Absent keys mean "theme default". */
export interface Look {
  class?: string;
  style?: NonNullable<Slide['style']>;
  background?: string;
  transition?: NonNullable<Slide['transition']>;
  anim?: string;
  build?: NonNullable<Slide['build']>;
}

/** The value that clears a following directive: `background: none` and `class: none`. */
const RESET = 'none';

/**
 * Applies directive scoping. A look field on a slide holds for the following slides until another
 * slide sets it again. With `applies: this` (the `_`-prefixed spot form) it holds for that slide
 * only and the running value is untouched.
 */
export function resolveLook(slides: readonly Slide[]): Look[] {
  const running: Record<string, unknown> = {};
  return slides.map((slide) => {
    const own: Record<string, unknown> = {};
    for (const key of LOOK_KEYS) {
      const value = slide[key];
      if (value === undefined) continue;
      if (slide.applies === 'this') own[key] = value;
      else running[key] = value;
    }
    const merged = { ...running, ...own };
    const look: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(merged)) {
      if ((key === 'background' || key === 'class') && value === RESET) continue;
      look[key] = value;
    }
    return look;
  });
}
