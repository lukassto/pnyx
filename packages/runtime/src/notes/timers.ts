// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Translate } from '../dom/data';
import type { Env } from '../dom/env';
import { type IconName, icon } from '../dom/icons';
import { type Ledger, ledgerMove, newLedger, pacing } from '../logic/pace';
import type { Session } from '../logic/session-types';
import type { Settings } from '../logic/settings';
import { elapsedMs, timerStarted } from '../logic/timer';
import type { TbData } from '../types';
import { createTimerDom } from './timers-dom';
import { paintPace } from './timers-pace';
import { planText, slideClockText, totalText } from './timers-text';

export interface Timers {
  readonly el: HTMLElement;
  update(): void;
}

/**
 * Timer in the top bar: Ready until the first step forward (or the start button), then elapsed
 * and remaining as chosen in the settings, the slide's own clock against its plan, and a pacing
 * chip that says in words why it shows what it shows.
 */
export function createTimers(
  env: Env,
  data: TbData,
  session: Session,
  t: Translate,
  settings: Settings,
): Timers {
  const { el, total, plan, slideClock, chip, why, pause } = createTimerDom(env, session);
  const timings = data.slides.map((s) => s.timingSec);
  let shownIcon: IconName | null = null;
  let ledger: Ledger | null = null;
  const track = (ms: number): Ledger => {
    const { slide, tEl } = session.state().nav.v;
    if (ledger === null) return (ledger = newLedger(timings.length, slide, tEl, ms > 0));
    // The clock went back: the timer was reset, so the talk starts over from here.
    if (ms < ledger.enteredMs) return (ledger = newLedger(timings.length, slide, 0, false));
    return (ledger = ledgerMove(ledger, slide, tEl));
  };
  const showPauseButton = (running: boolean, started: boolean): void => {
    const name: IconName = running ? 'pause' : 'play';
    const label = t(running ? 'notes.pause' : started ? 'notes.resume' : 'notes.start');
    pause.title = label;
    pause.setAttribute('aria-label', label);
    if (name !== shownIcon) {
      shownIcon = name;
      pause.replaceChildren(icon(env, name));
    }
  };
  return {
    el,
    update: () => {
      const s = session.state();
      const { running } = s.timer.v;
      const started = timerStarted(s.timer.v);
      const ms = elapsedMs(s.timer.v, env.clock.now());
      const planSec = (settings.get('duration') || 0) * 60 || data.durationSec;
      const mode = settings.get('timerMode');
      total.textContent = totalText(t, { started, mode, planSec, ms });
      plan.textContent = planText(t, mode, planSec);
      el.classList.toggle('is-over', planSec > 0 && ms / 1000 > planSec);
      el.classList.toggle('is-paused', started && !running);
      el.classList.toggle('is-ready', !started);
      const p = pacing(timings, track(ms), ms);
      slideClock.hidden = !started;
      slideClock.textContent = slideClockText(t, p);
      paintPace(t, { chip, why }, p, started && settings.get('pacing') !== 'off');
      showPauseButton(running, started);
    },
  };
}
