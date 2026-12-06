// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';

export type Spot = readonly [x: number, y: number];

/**
 * The newest spots of a moving pointer, newest first. A spot closer than `minDist` (in stage
 * share) to the last one is dropped, so a pointer that rests does not squeeze its trail into one
 * dot, and the list never grows past `max`.
 */
export function pushSpot(
  spots: readonly Spot[],
  at: Spot,
  max: number,
  minDist: number = DEFAULTS.trail.minDist,
): readonly Spot[] {
  const last = spots[0];
  if (last && Math.hypot(at[0] - last[0], at[1] - last[1]) < minDist) return spots;
  return [at, ...spots].slice(0, Math.max(0, max));
}
