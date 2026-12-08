// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Slide } from '../schema/slide';

/** The files of the deck folder that one slide refers to, by kind. */
export interface SlideFiles {
  readonly images: readonly string[];
  readonly videos: readonly string[];
}

/** Images and videos a slide refers to: pictures, card images, posters and video files. */
export function slideFiles(slide: Slide): SlideFiles {
  if (slide.type === 'image') return { images: slide.images.map((image) => image.src), videos: [] };
  if (slide.type === 'cards')
    return {
      images: slide.cards.flatMap((card) => (card.image === undefined ? [] : [card.image.src])),
      videos: [],
    };
  if (slide.type === 'video')
    return {
      images: slide.poster === undefined ? [] : [slide.poster],
      videos: slide.src === undefined ? [] : [slide.src],
    };
  return { images: [], videos: [] };
}
