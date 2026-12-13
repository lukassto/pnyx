// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Where the time of one slide comes from. */
type BudgetSource = 'set' | 'cue' | 'auto';

/** Inputs of the per-slide time plan. */
export interface BudgetInput {
  /** Talk length in seconds. */
  readonly totalSec: number;
  /** The deck's own plan per slide, used as weights when the rest of the talk is spread. */
  readonly weights: readonly number[];
  /** Seconds from a `[time]` cue per slide, or null. */
  readonly cues: readonly (number | null)[];
  /** Seconds the presenter set per slide index. */
  readonly overrides: Readonly<Record<string, number>>;
  readonly useCues: boolean;
  readonly mode: 'spread' | 'fixed';
  readonly slideDefault: number;
  readonly minSec: number;
  readonly stepSec: number;
}

/** The plan: seconds per slide, where each comes from, start offsets and the total. */
export interface Budget {
  readonly sec: readonly number[];
  readonly src: readonly BudgetSource[];
  readonly start: readonly number[];
  readonly total: number;
}

/** Seconds of a cue duration such as `90s`, `2m` or `1m30s`, or null. */
export function parseDuration(s: string | null | undefined): number | null {
  const m = /^(?:(\d+)m)?(?:(\d+)s)?$/.exec(s ?? '');
  if (!m || (!m[1] && !m[2])) return null;
  return Number(m[1] ?? 0) * 60 + Number(m[2] ?? 0);
}

/** A duration as cue text: `4m`, `45s` or `1m30s`. */
export function formatDuration(sec: number): string {
  if (sec % 60 === 0) return `${sec / 60}m`;
  if (sec < 60) return `${sec}s`;
  return `${Math.floor(sec / 60)}m${sec % 60}s`;
}

const round = (v: number, step: number): number => Math.round(v / step) * step;

/**
 * The time plan per slide. A value the presenter set wins, then a `[time]` cue, then the rest:
 * a fixed default per slide, or the rest of the talk spread over the other slides in proportion
 * to the deck's plan, rounded to a step and never below a minimum.
 */
export function planBudget(b: BudgetInput): Budget {
  const n = b.weights.length;
  const fixed: (number | null)[] = [];
  const src: BudgetSource[] = [];
  for (let i = 0; i < n; i++) {
    const set = b.overrides[i];
    const cue = b.useCues ? (b.cues[i] ?? null) : null;
    fixed.push(set ?? cue);
    src.push(set !== undefined ? 'set' : cue !== null ? 'cue' : 'auto');
  }
  let sec: number[];
  if (b.mode === 'fixed') sec = fixed.map((f) => f ?? b.slideDefault);
  else {
    const taken = fixed.reduce<number>((a, f) => a + (f ?? 0), 0);
    const free = fixed.map((f, i) => (f === null ? Math.max(b.weights[i] ?? 0, 0) : 0));
    const freeCount = fixed.filter((f) => f === null).length;
    const weightSum = free.reduce((a, w) => a + w, 0);
    const rest = Math.max(0, b.totalSec - taken);
    sec = fixed.map((f, i) => {
      if (f !== null) return f;
      const share = weightSum > 0 ? (rest * (free[i] ?? 0)) / weightSum : rest / freeCount;
      return Math.max(b.minSec, round(share, b.stepSec));
    });
  }
  const start: number[] = [];
  let acc = 0;
  for (const s of sec) {
    start.push(acc);
    acc += s;
  }
  return { sec, src, start, total: acc };
}
