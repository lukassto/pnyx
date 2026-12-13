// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import {
  ENV_SPEAKER_PREFS_BUDGET_MIN_SEC,
  ENV_SPEAKER_PREFS_BUDGET_STEP_SEC,
} from '../config/generated';
import type { Env } from '../dom/env';
import { setSafeHtml } from '../dom/safe-html';
import { type Ledger, ledgerMove, newLedger } from '../logic/pace';
import type { Session } from '../logic/session-types';
import type { Settings } from '../logic/settings';
import { elapsedMs, timerStarted } from '../logic/timer';
import type { TbData } from '../types';
import { type Budget, parseDuration, planBudget } from './logic/budget';
import type { ClockInput, RunState } from './logic/clock';
import type { PrefStore } from './logic/prefs-store';

/** The talk as the interface sees it: position, timer state and the time plan. */
export interface Talk {
  readonly total: number;
  readonly idx: () => number;
  readonly go: (i: number) => void;
  /** Step forward or back, or to the first or last slide. */
  readonly step: (to: 'next' | 'prev' | 'first' | 'last') => void;
  readonly run: () => RunState;
  readonly budget: () => Budget;
  /** The input of every timer figure, at the current time. */
  readonly clock: () => ClockInput;
  readonly toggle: () => void;
  readonly reset: () => void;
  /** Stop the timer and mark the talk as finished. */
  readonly finish: () => void;
  /** Leave the finished state and pause, or run again when `running`. */
  readonly unfinish: (running: boolean) => void;
  /** Seconds of the `[time]` cue of a slide, or null. */
  readonly cueSec: (i: number) => number | null;
  readonly talkSec: () => number;
}

function cueSeconds(data: TbData, doc: Document): (number | null)[] {
  const box = doc.createElement('div');
  return data.slides.map((s) => {
    setSafeHtml(doc, box, s.notesHtml);
    const label = box.querySelector('.pnx-cue-time .pnx-cue-label');
    return parseDuration(label?.textContent.trim());
  });
}

/** Build the talk model over a session. `done` is local to this page. */
// eslint-disable-next-line max-lines-per-function -- one closure shares the ledger and the finished flag across the talk methods
export function createTalk(
  env: Env,
  data: TbData,
  session: Session,
  settings: Settings,
  prefs: PrefStore,
): Talk {
  const total = data.slides.length;
  const weights = data.slides.map((s) => s.timingSec);
  const cues = cueSeconds(data, env.doc);
  let done = false;
  let ledger: Ledger | null = null;
  const talkSec = (): number => (settings.get('duration') || 0) * 60 || data.durationSec;
  const budget = (): Budget =>
    planBudget({
      totalSec: talkSec(),
      weights,
      cues,
      overrides: prefs.get('overrides'),
      useCues: prefs.get('cueBudget'),
      mode: prefs.get('budgetMode'),
      slideDefault: prefs.get('slideDefault'),
      minSec: ENV_SPEAKER_PREFS_BUDGET_MIN_SEC,
      stepSec: ENV_SPEAKER_PREFS_BUDGET_STEP_SEC,
    });
  const track = (ms: number): Ledger => {
    const { slide, tEl } = session.state().nav.v;
    if (ledger === null) return (ledger = newLedger(total, slide, tEl, ms > 0));
    if (ms < ledger.enteredMs) return (ledger = newLedger(total, slide, 0, false));
    return (ledger = ledgerMove(ledger, slide, tEl));
  };
  const run = (): RunState => {
    const tv = session.state().timer.v;
    if (done) return 'done';
    if (tv.running) return 'run';
    return timerStarted(tv) ? 'pause' : 'ready';
  };
  const clock = (): ClockInput => {
    const ms = elapsedMs(session.state().timer.v, env.clock.now());
    const l = track(ms);
    const here = l.spent[l.slide];
    const slideT = (typeof here === 'number' ? here : 0) + Math.max(0, ms - l.enteredMs) / 1000;
    return {
      run: run(),
      elapsed: ms / 1000,
      slideT,
      spent: l.spent.map((v) => (typeof v === 'number' ? v : null)),
      idx: l.slide,
      budget: budget(),
      paceOn: settings.get('pacing') !== 'off',
      tolerance: prefs.get('tolerance'),
    };
  };
  /** Only the "with the first slide change" start lets a step forward start the timer. */
  const navOpts = (): { keepTimer: boolean } => ({
    keepTimer: prefs.get('timerStart') !== 'advance',
  });
  const running = (): boolean => session.state().timer.v.running;
  return {
    total,
    idx: () => session.nav().slide,
    go: (i) => {
      const to = Math.min(total - 1, Math.max(0, i));
      if (to !== session.nav().slide) session.go({ t: 'goto', slide: to, step: 0 }, navOpts());
    },
    step: (to) => {
      session.go({ t: to }, navOpts());
    },
    run,
    budget,
    clock,
    toggle: () => {
      done = false;
      session.timer('toggle');
    },
    reset: () => {
      done = false;
      session.timer('reset');
    },
    finish: () => {
      if (running()) session.timer('toggle');
      done = true;
    },
    unfinish: (wasRunning) => {
      done = false;
      if (wasRunning && !running()) session.timer('toggle');
    },
    cueSec: (i) => cues[i] ?? null,
    talkSec,
  };
}
