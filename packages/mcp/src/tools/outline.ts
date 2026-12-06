// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Deck } from '@pnyx/core';
import { inlineToPlain, parseInline } from '@pnyx/core';

const MAX_TITLE = 80;

const words = (text: string): number => text.split(/\s+/).filter((w) => w !== '').length;

/** The text that names a slide: its title, or the first text field it has. */
function slideTitle(slide: Record<string, unknown>): string {
  for (const key of ['title', 'text', 'headline', 'quote', 'label']) {
    const value = slide[key];
    if (typeof value === 'string' && value !== '')
      return inlineToPlain(parseInline(value).nodes).replace(/\s+/g, ' ').slice(0, MAX_TITLE);
  }
  return '';
}

export function outlineOf(deck: Deck): {
  index: number;
  id: string;
  type: string;
  title: string;
  notesWords: number;
}[] {
  return deck.slides.map((slide, i) => ({
    index: i + 1,
    id: slide.id,
    type: slide.type,
    title: slideTitle(slide as unknown as Record<string, unknown>),
    notesWords: words(slide.notes),
  }));
}
