// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { IMPORT_LIMITS as L } from './limits';
import { pick } from './sheet';
import type { Sheet } from './sheet';
import { mostCommon } from './look-shape';

/** The motion defaults a theme can express: an entrance preset and its duration. */
export interface MotionFacts {
  readonly enter: 'fade-up' | 'fade-in';
  readonly duration?: number;
}

const TIME = /(\d*\.?\d+)(ms|s)\b/;
const RISING = /up|rise|slide|translate|lift/i;

/** Reads CSS animations. The page's keyframes are never copied, only the kind of entrance is named. */
export function readMotion(sheet: Sheet, keyframes: number): MotionFacts | undefined {
  const found = pick(sheet, () => true, ['animation', 'animation-name', 'animation-duration']);
  if (found.length === 0 && keyframes === 0) return undefined;
  const times = found.flatMap(({ value }) => {
    const m = TIME.exec(value);
    if (m?.[1] === undefined) return [];
    const n = Number.parseFloat(m[1]) * (m[2] === 's' ? 1000 : 1);
    return [Math.round(Math.min(L.durationMs.max, Math.max(L.durationMs.min, n)))];
  });
  const duration = mostCommon(times);
  const enter = found.some(({ value }) => RISING.test(value)) ? 'fade-up' : 'fade-in';
  return { enter, ...(duration === undefined ? {} : { duration }) };
}
