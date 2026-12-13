// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { parseBackground } from '../schema/extend';
import type { Slide } from '../schema/slide';

/** The files of the deck folder that one slide refers to, by kind. */
export interface SlideFiles {
  readonly images: readonly string[];
  readonly videos: readonly string[];
}

/** The files a slide's content shows: pictures, card images, posters and video files. */
function contentFiles(slide: Slide): SlideFiles {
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
  if (slide.type === 'scene')
    return {
      images: slide.nodes.flatMap((n) =>
        [n.image, n.before?.image, n.after?.image].filter(
          (src): src is string => src !== undefined,
        ),
      ),
      videos: [],
    };
  return { images: [], videos: [] };
}

/** The pictures and videos behind a slide: its own background and its layers. */
function lookFiles(slide: Slide): SlideFiles {
  const bg = slide.background === undefined ? undefined : parseBackground(slide.background);
  const layers = slide.layers === undefined || slide.layers === 'none' ? [] : slide.layers;
  return {
    images: [...(bg?.kind === 'image' ? [bg.src] : []), ...layers.map((layer) => layer.image)],
    videos: bg?.kind === 'video' ? [bg.src] : [],
  };
}

/** Images and videos a slide refers to: content files, its background and its layers. */
export function slideFiles(slide: Slide): SlideFiles {
  const content = contentFiles(slide);
  const look = lookFiles(slide);
  return {
    images: [...content.images, ...look.images],
    videos: [...content.videos, ...look.videos],
  };
}
