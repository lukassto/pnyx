// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type { Slide, SlideInput } from '../schema/slide';
import { inlineToPlain, parseInline } from '../text/inline';

const MAX_WORDS = 5;
const COMBINING = /[̀-ͯ]/g;

function slugify(text: string, fallback: string): string {
  const base = text
    .normalize('NFKD')
    .replace(COMBINING, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const cut = base
    .split('-')
    .slice(0, MAX_WORDS)
    .join('-')
    .slice(0, DEFAULTS.slide.maxIdLength - 4)
    .replace(/-+$/, '');
  return cut === '' ? fallback : cut;
}

function sourceText(slide: SlideInput): string {
  const text =
    'title' in slide && slide.title !== undefined
      ? slide.title
      : 'text' in slide
        ? slide.text
        : 'label' in slide
          ? slide.label
          : undefined;
  return typeof text === 'string' ? inlineToPlain(parseInline(text).nodes) : '';
}

/**
 * Gives every slide an id and notes. Explicit ids are kept as they are; generated ids come from
 * the title or text and get a numeric suffix when taken, so generated ids never collide.
 */
export function finalizeSlides(inputs: readonly SlideInput[]): Slide[] {
  const taken = new Set(inputs.flatMap((slide) => (slide.id === undefined ? [] : [slide.id])));
  return inputs.map((input) => {
    let id = input.id;
    if (id === undefined) {
      const base = slugify(sourceText(input), input.type);
      id = base;
      for (let n = 2; taken.has(id); n += 1) id = `${base}-${n}`;
      taken.add(id);
    }
    const { notes, ...rest } = input;
    return { ...rest, id, notes: (notes ?? '').trim() } as Slide;
  });
}
