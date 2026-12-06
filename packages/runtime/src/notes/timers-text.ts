// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Translate } from '../dom/data';
import type { PacingResult } from '../logic/pace';
import { formatClock, formatDelta } from '../logic/timer';

/** The big clock: "Ready" before the start, else elapsed, or time left when that mode is chosen. */
export function totalText(
  t: Translate,
  p: { started: boolean; mode: string; planSec: number; ms: number },
): string {
  if (!p.started) return t('notes.ready');
  if (p.mode === 'remaining' && p.planSec > 0) {
    const left = p.planSec * 1000 - p.ms;
    return `${left < 0 ? '+' : ''}${formatClock(Math.abs(left))}`;
  }
  return formatClock(p.ms);
}

/** The planned total next to the clock, shown only in the "both" mode. */
export function planText(t: Translate, mode: string, planSec: number): string {
  return mode === 'both' && planSec > 0
    ? t('notes.total', { time: formatClock(planSec * 1000) })
    : '';
}

/** The clock of the current slide, with its plan when it has one. */
export function slideClockText(t: Translate, p: PacingResult): string {
  const time = formatClock(p.slideSec * 1000);
  return p.plannedSec > 0
    ? t('notes.slideOfPlan', { time, plan: formatClock(p.plannedSec * 1000) })
    : t('notes.slideOnly', { time });
}

/** Ahead, behind or on track, in words. Empty when the pace is unknown. */
export function paceLead(t: Translate, p: PacingResult): string {
  if (p.pace === 'ahead') return t('notes.paceAhead', { time: formatDelta(p.deltaSec) });
  if (p.pace === 'behind') return t('notes.paceBehind', { time: formatDelta(p.deltaSec) });
  return p.pace === 'ontrack' ? t('notes.paceOn') : '';
}

/** Why the pace is what it is, falling back to the skipped-slides note. */
export function paceCause(t: Translate, p: PacingResult, skip: string): string {
  const planned = p.plannedSec > 0 ? formatClock(p.plannedSec * 1000) : '';
  const cause = {
    none: '',
    'earlier-short': t('notes.causeAhead'),
    'earlier-long': t('notes.causeEarlierBehind'),
    'this-slide': t('notes.causeSlide', { time: planned }),
  }[p.cause];
  return skip !== '' && cause === '' ? t('notes.causeSkipped') : cause;
}
