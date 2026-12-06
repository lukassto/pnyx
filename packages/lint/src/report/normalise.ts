// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { RawMeasurements, RawText } from '../collect/raw';
import { analyseLines } from '../collect/text-lines';
import type { Measurements, TextBlock } from '../types';

const text = (raw: RawText): TextBlock => {
  const { wordBoxes, ...rest } = raw;
  const info = analyseLines(wordBoxes);
  return {
    ...rest,
    box: info.box,
    lines: info.lines,
    lastLineWords: info.lastLineWords,
    words: wordBoxes.length,
    area: wordBoxes.reduce((sum, w) => sum + w.w * w.h, 0),
  };
};

export interface Extras {
  readonly files: Measurements['files'];
  readonly failed: Measurements['failed'];
  readonly motion: Measurements['motion'];
  readonly trust: Measurements['options']['trust'];
}

/** Turns the raw page data into measurements: line counts and areas come from the word boxes. */
export function normalise(raw: RawMeasurements, extras: Extras): Measurements {
  return {
    stage: raw.stage,
    tokens: raw.tokens,
    slides: raw.slides.map((slide) => ({ ...slide, texts: slide.texts.map(text) })),
    files: extras.files,
    failed: extras.failed,
    motion: extras.motion,
    options: { trust: extras.trust },
  };
}
