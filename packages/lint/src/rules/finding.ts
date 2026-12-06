// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Finding, Measurements, SlideMeasure, TextBlock } from '../types';

/** The 1-based slide number of a slide measurement. */
export const numberOf = (slide: SlideMeasure): number => slide.index + 1;

/** A finding at a slide (when given) and selector, with optional numbers. */
export function finding(
  slide: SlideMeasure | undefined,
  selector: string,
  extra: Omit<Finding, 'slide' | 'selector'> = {},
): Finding {
  return { ...(slide === undefined ? {} : { slide: numberOf(slide) }), selector, ...extra };
}

/** Runs `fn` on every slide and joins the findings. */
export function perSlide(
  m: Measurements,
  fn: (slide: SlideMeasure) => readonly Finding[],
): readonly Finding[] {
  return m.slides.flatMap((slide) => fn(slide));
}

/** Text blocks that count as slide content, so not the footer or the logo. */
export const contentTexts = (slide: SlideMeasure): readonly TextBlock[] =>
  slide.texts.filter((text) => text.role !== 'footer' && !text.decor);
