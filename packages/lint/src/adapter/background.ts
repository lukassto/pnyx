// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { RawMeasurements } from '../collect/raw';
import { decodePng } from '../png/codec';
import { samplePixels } from '../png/sample';
import type { PageSession } from './ports';

/** Samples per axis in one word. Smooth backgrounds need few, gradients get several. */
const WORD_SAMPLES = 6;

/**
 * Adds the pixels behind each text block. The slide is photographed with transparent text, so what
 * is sampled is the gradient or image the text sits on.
 */
export async function sampleBackgrounds(
  page: PageSession,
  raw: RawMeasurements,
): Promise<RawMeasurements> {
  const slides = [];
  for (const slide of raw.slides) {
    const image = decodePng(await page.screenshot(slide.id, { hideText: true }));
    slides.push({
      ...slide,
      texts: slide.texts.map((text) => {
        if (image === undefined) return text;
        const samples = text.colors.map((_, c) =>
          text.wordBoxes
            .filter((w) => w.c === c)
            .flatMap((w) => samplePixels(image, w, WORD_SAMPLES)),
        );
        return { ...text, samples };
      }),
    });
  }
  return { ...raw, slides };
}
