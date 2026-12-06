// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Selectors } from '../config/thresholds';
import type { Box, Measurements, SlideMeasure, TextBlock } from '../types';

/** What the browser returns for a text block: word rectangles instead of line counts. */
export type RawText = Omit<
  TextBlock,
  'box' | 'lines' | 'lastLineWords' | 'words' | 'samples' | 'area'
> & {
  /** Word rectangles, each with the index of its text colour in `colors`. */
  readonly wordBoxes: readonly (Box & { readonly c: number })[];
};

export type RawSlide = Omit<SlideMeasure, 'texts'> & {
  readonly texts: readonly RawText[];
};

export type RawMeasurements = Pick<Measurements, 'stage' | 'tokens'> & {
  readonly slides: readonly RawSlide[];
};

export interface CollectOptions {
  readonly selectors: Selectors;
  /** Custom property names of the theme colours. */
  readonly tokenVars: readonly string[];
  readonly maxWords: number;
}
