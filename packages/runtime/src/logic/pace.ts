// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';

/**
 * Time actually spent per slide, kept by the speaker page. `undefined` is a slide never shown,
 * `null` one that was shown before this page started watching (its time is unknown and counts as
 * on plan), a number is the seconds spent.
 */
export interface Ledger {
  readonly slide: number;
  /** Timer milliseconds when the current slide was entered. Build steps do not change it. */
  readonly enteredMs: number;
  readonly spent: readonly (number | null | undefined)[];
}

/**
 * A ledger for a page that starts at `slide`. With `assume` the earlier slides count as shown
 * on plan (the talk was already running, for example after a reload), otherwise they are skipped.
 */
export function newLedger(
  total: number,
  slide: number,
  enteredMs: number,
  assume: boolean,
): Ledger {
  const spent = Array.from({ length: total }, (_, i): number | null | undefined =>
    i < slide ? (assume ? null : undefined) : undefined,
  );
  spent[slide] = 0;
  return { slide, enteredMs, spent };
}

/** Record that the talk is now on `slide`, entered at `tElMs`. The same slide keeps the entry time. */
export function ledgerMove(l: Ledger, slide: number, tElMs: number): Ledger {
  if (slide === l.slide) return l;
  const spent = [...l.spent];
  const was = spent[l.slide];
  spent[l.slide] = (typeof was === 'number' ? was : 0) + Math.max(0, tElMs - l.enteredMs) / 1000;
  spent[slide] ??= 0;
  return { slide, enteredMs: tElMs, spent };
}

type Pace = 'none' | 'ahead' | 'ontrack' | 'behind';
type PaceCause = 'none' | 'earlier-short' | 'earlier-long' | 'this-slide';

export interface PacingResult {
  readonly pace: Pace;
  /** Why the pace is what it is, so the speaker page can say it in words. */
  readonly cause: PaceCause;
  /** Seconds ahead or behind (positive), zero when on track. */
  readonly deltaSec: number;
  /** Slides before the current one that were never shown (a jump went past them). */
  readonly skipped: number;
  /** Seconds on the current slide and its planned seconds (0 without a plan). */
  readonly slideSec: number;
  readonly plannedSec: number;
}

/** Spent and planned seconds of the slides left behind, and how many a jump skipped. */
function tallyLeftBehind(timings: readonly number[], l: Ledger) {
  let skipped = 0;
  let actual = 0;
  let planned = 0;
  for (let i = 0; i < l.slide; i++) {
    const s = l.spent[i];
    if (s === undefined) skipped++;
    else if (s !== null) {
      actual += s;
      planned += timings[i] ?? 0;
    }
  }
  return { skipped, actual, planned };
}

/**
 * Pacing from time actually spent. Only slides left behind in order count, and only those that
 * were shown: their spent seconds are compared with their planned seconds, and the current slide
 * adds its overrun once it is past its own plan. Slides a jump skipped are neither planned nor
 * spent, so skipping never shows up as a lead; they are counted in `skipped` instead.
 */
export function pacing(
  timings: readonly number[],
  l: Ledger,
  elapsedMs: number,
  toleranceSec: number = DEFAULTS.pacing.toleranceSec,
): PacingResult {
  const slideSec = Math.max(0, elapsedMs - l.enteredMs) / 1000;
  const plannedSec = timings[l.slide] ?? 0;
  const { skipped, actual, planned } = tallyLeftBehind(timings, l);
  const base = { skipped, slideSec, plannedSec };
  if (!timings.some((t) => t > 0)) return { ...base, pace: 'none', cause: 'none', deltaSec: 0 };
  const over = plannedSec > 0 ? Math.max(0, slideSec - plannedSec) : 0;
  const net = actual + over - planned;
  if (net > toleranceSec)
    return {
      ...base,
      pace: 'behind',
      cause: over > toleranceSec ? 'this-slide' : 'earlier-long',
      deltaSec: Math.round(net),
    };
  if (-net > toleranceSec)
    return { ...base, pace: 'ahead', cause: 'earlier-short', deltaSec: Math.round(-net) };
  return { ...base, pace: 'ontrack', cause: 'none', deltaSec: 0 };
}
