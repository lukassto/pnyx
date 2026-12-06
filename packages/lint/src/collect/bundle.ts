// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { MAX_WORDS_PER_BLOCK, SELECTORS, TOKEN_VARS } from '../config/thresholds';
import { collect, collectMotion } from './collect';
import {
  backgroundOf,
  boxOf,
  missingGlyphs,
  selOf,
  svgFit,
  toRgb,
  wordBoxesOf,
} from './dom-measure';
import type { Helpers } from './dom-measure';
import { customParts, imageBlocks, measureSlide } from './slide';
import { drawingParts, svgTextBlock, svgTextBlocks } from './svg-text';
import { coloredWords, roleOf, textBlock, textBlocks } from './texts';

/** Every function that is sent to the page, by the name the others call it under. */
export const PAGE_HELPERS: Helpers = {
  selOf,
  toRgb,
  boxOf,
  missingGlyphs,
  backgroundOf,
  wordBoxesOf,
  svgFit,
  textBlocks,
  textBlock,
  coloredWords,
  roleOf,
  measureSlide,
  imageBlocks,
  customParts,
  svgTextBlocks,
  svgTextBlock,
  drawingParts,
};

// `Function.prototype.toString` gives each function's own source. The functions call each other
// through explicit arguments, so bundler renames cannot break the string.
const wire = (fn: (...args: never[]) => unknown): string => fn.toString();

/** Source of an expression that runs `collectMotion` in the page. */
export const motionSource = (): string => `(${wire(collectMotion)})()`;

/** Source of an expression that evaluates to a `() => Promise<RawMeasurements>` function. */
export function collectSource(): string {
  const helpers = Object.entries<(...args: never[]) => unknown>({ ...PAGE_HELPERS })
    .map(([name, fn]) => `${name}:${wire(fn)}`)
    .join(',');
  const opts = JSON.stringify({
    selectors: SELECTORS,
    tokenVars: TOKEN_VARS,
    maxWords: MAX_WORDS_PER_BLOCK,
  });
  return `(async () => { const h = {${helpers}}; return (${wire(collect)})(${opts}, h); })()`;
}
