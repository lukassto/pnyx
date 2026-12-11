// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Slide } from '../schema/slide';

/**
 * How many items a slide lists, the numbers a `[point N]` cue can name: agenda items, cards, steps,
 * events, links, list items, images, table rows and the longer side of a comparison. An `html` or `custom`
 * slide has no countable items, so it returns undefined and no number is out of range. Other types
 * have none.
 */
export function slideItemCount(slide: Slide): number | undefined {
  switch (slide.type) {
    case 'html':
    case 'custom':
      return undefined;
    case 'agenda':
      return slide.items.length;
    case 'cards':
      return slide.cards.length;
    case 'steps':
      return slide.steps.length;
    case 'timeline':
      return slide.events.length;
    case 'links':
      return slide.links.length;
    case 'list':
      return slide.items.length;
    case 'image':
      return slide.images.length;
    case 'table':
      return slide.rows.length;
    case 'compare':
      return Math.max(slide.left.items.length, slide.right.items.length);
    default:
      return 0;
  }
}
