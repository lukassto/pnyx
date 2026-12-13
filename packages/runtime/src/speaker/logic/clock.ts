// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { formatClock } from '../../logic/timer';
import type { Budget } from './budget';
import type { Prefs } from './prefs';

/** The four states of the talk timer. */
export type RunState = 'ready' | 'run' | 'pause' | 'done';

/** Pace against the plan. */
export type PaceState = 'none' | 'ontrack' | 'ahead' | 'behind' | 'over';

/** Everything the timer shows is computed from this. Times in seconds. */
export interface ClockInput {
  readonly run: RunState;
  readonly elapsed: number;
  /** Time on the current slide, earlier visits included. */
  readonly slideT: number;
  /** Seconds spent per slide, null for a slide not shown yet. */
  readonly spent: readonly (number | null)[];
  readonly idx: number;
  readonly budget: Budget;
  readonly paceOn: boolean;
  readonly tolerance: number;
}

/** `mm:ss`, or `h:mm:ss` from one hour, of the absolute value, rounded. */
export const mmss = (sec: number): string => formatClock(Math.round(Math.abs(sec)) * 1000);

/** Seconds the plan says should have passed: shown slides before this one, and this one so far. */
export function plannedSec(c: ClockInput): number {
  let sum = 0;
  for (let i = 0; i < c.idx; i++)
    if (c.spent[i] !== null && c.spent[i] !== undefined) sum += c.budget.sec[i] ?? 0;
  return sum + Math.min(c.slideT, c.budget.sec[c.idx] ?? 0);
}

/** The pace and the seconds ahead (negative) or behind (positive). */
export function paceOf(c: ClockInput): { p: PaceState; d: number } {
  if (c.run === 'ready' || !c.paceOn) return { p: 'none', d: 0 };
  const d = c.elapsed - plannedSec(c);
  const tol = c.tolerance;
  if (c.elapsed > c.budget.total + tol) return { p: 'over', d };
  if (d > tol) return { p: 'behind', d };
  if (d < -tol) return { p: 'ahead', d };
  return { p: 'ontrack', d };
}

/** The current slide against its budget: fraction used, a level and seconds left. */
export function slideStateOf(c: ClockInput): {
  f: number;
  p: 'ok' | 'behind' | 'over';
  left: number;
} {
  const bud = c.budget.sec[c.idx] ?? 0;
  const f = bud > 0 ? c.slideT / bud : 0;
  return { f, p: f > 1.25 ? 'over' : f > 1 ? 'behind' : 'ok', left: bud - c.slideT };
}

/** One timer figure: the value and the key of its caption. `rem` marks a remaining time. */
export interface Figure {
  readonly v: string;
  readonly c: string;
  readonly rem?: boolean;
}

/** Formats a wall clock time; the page passes one that follows the 12 or 24 hour setting. */
export type ClockFormat = (epochMs: number) => string;

/** The two figures of the timer for a display mode, or null when the timer is hidden. */
export function figuresOf(
  c: ClockInput,
  mode: Prefs['timerMode'],
  now: number,
  clock: ClockFormat,
): readonly [Figure, Figure] | null {
  const total = c.budget.total;
  const rem = total - c.elapsed;
  const E: Figure = { v: mmss(c.elapsed), c: 'elapsed' };
  const L: Figure = {
    v: `${rem < 0 ? '+' : ''}${mmss(rem)}`,
    c: rem < 0 ? 'over' : 'left',
    rem: true,
  };
  switch (mode) {
    case 'both':
      return [E, L];
    case 'elapsed':
      return [E, { v: mmss(total), c: 'planned' }];
    case 'remaining':
      return [L, E];
    case 'plan':
      return [
        { v: mmss(c.elapsed), c: 'actual' },
        { v: mmss(plannedSec(c)), c: 'plan' },
      ];
    case 'clock':
      return [
        { v: clock(now), c: 'clock' },
        { v: clock(now + Math.max(0, rem) * 1000), c: 'ends' },
      ];
    case 'slide':
      return [
        { v: mmss(c.slideT), c: 'slide' },
        { v: mmss(c.budget.sec[c.idx] ?? 0), c: 'budget' },
      ];
    default:
      return null;
  }
}

/** Warning level of the remaining time: over the plan, low (within `warnSec`), or none. */
export function remainingLevel(c: ClockInput, warnSec: number): '' | 'low' | 'over' {
  if (c.run === 'done') return '';
  const rem = c.budget.total - c.elapsed;
  if (rem < 0) return 'over';
  return warnSec > 0 && rem < warnSec ? 'low' : '';
}

/** The key and values of the tab title prefix for the timer state, or null without one. */
export function tabPrefix(c: ClockInput): { key: string; values: Record<string, string> } | null {
  const t = mmss(c.elapsed);
  if (c.run === 'ready') return { key: 'ui.tab.ready', values: {} };
  if (c.run === 'done') return { key: 'ui.tab.done', values: { t } };
  if (c.run === 'pause') return { key: 'ui.tab.paused', values: { t } };
  if (paceOf(c).p === 'over')
    return { key: 'ui.tab.over', values: { t: mmss(c.elapsed - c.budget.total) } };
  return { key: 'ui.tab.running', values: { t } };
}
