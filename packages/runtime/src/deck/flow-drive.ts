// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Mode } from '../dom/data';
import type { Env } from '../dom/env';
import { startFlowTicker } from '../logic/flow-tick';
import type { FlowTicker } from '../logic/flow-tick';
import type { PageSession } from '../logic/session-types';
import { timerStarted } from '../logic/timer';

/** The parts that move by themselves: `steps` flows and scenes with `drive: auto`. */
const AUTO = '.pnx-wrap[data-drive="auto"],.pnx-scene[data-drive="auto"]';

/** The self-moving lights of `steps` and `scene` slides with `drive: auto`. */
export interface FlowDriver {
  /** The slide on show and whether the speaker's timer is paused. */
  show(slide: number, timerPaused: boolean): void;
  stop(): void;
}

const MIN_MS = 800;
const MAX_MS = 8000;
/** The most steps a self-moving part can have, so a page that is data cannot ask for more. */
const MAX_STEPS = 24;

/** The interval written by the renderer, clamped again because the page is data. */
function intervalOf(el: Element): number {
  const ms = Number(el.getAttribute('data-interval'));
  return Number.isFinite(ms) ? Math.min(MAX_MS, Math.max(MIN_MS, ms)) : MIN_MS * 2;
}

/** Steps of a self-moving part: the count the renderer wrote, or the cards of a `steps` flow. */
function countOf(el: Element): number {
  const written = Number(el.getAttribute('data-count'));
  if (Number.isInteger(written) && written > 0 && written <= MAX_STEPS) return written;
  return el.querySelectorAll('.pnx-flow > li').length;
}

/**
 * Starts the light of the flow on the slide on show and puts it out when the slide is left, so a
 * flow always begins at step 1. It holds while the speaker's timer is paused or the tab is hidden.
 * `calm` (static, print, reduced motion) starts nothing: the stylesheet then shows every step lit.
 */
export function createFlowDriver(
  env: Env,
  nodes: readonly HTMLElement[],
  calm: boolean,
): FlowDriver {
  let current = -1;
  let running: { el: Element; ticker: FlowTicker }[] = [];
  const hidden = (): boolean => env.doc.visibilityState === 'hidden';
  const stopAll = (): void => {
    running.forEach((r) => r.ticker.stop());
    running = [];
  };
  const onVisibility = (): void => running.forEach((r) => r.ticker.pause('hidden', hidden()));
  env.doc.addEventListener('visibilitychange', onVisibility);

  const start = (slide: number): void => {
    const flows = nodes[slide]?.querySelectorAll(AUTO) ?? [];
    running = Array.from(flows, (el) => {
      const count = countOf(el);
      const repeat = el.getAttribute('data-repeat') === 'loop' ? 'loop' : 'once';
      const ticker = startFlowTicker(
        env.clock,
        { count, interval: intervalOf(el), repeat },
        (step) => {
          if (step === 0) el.removeAttribute('data-tick');
          else el.setAttribute('data-tick', String(step));
        },
      );
      ticker.pause('hidden', hidden());
      return { el, ticker };
    });
  };

  return {
    show: (slide, timerPaused) => {
      if (calm) return;
      if (slide !== current) {
        stopAll();
        current = slide;
        start(slide);
      }
      running.forEach((r) => r.ticker.pause('timer', timerPaused));
    },
    stop: () => {
      stopAll();
      env.doc.removeEventListener('visibilitychange', onVisibility);
    },
  };
}

/**
 * Whether the motion of the slides holds still: the presenter paused it, or the talk timer ran
 * and stands still now. Both are one pause for the audience.
 */
export function motionPaused(session: Pick<PageSession, 'state'>): boolean {
  const s = session.state();
  const t = s.timer.v;
  return s.motion.v || (timerStarted(t) && !t.running);
}

/**
 * The flows of the deck page, kept in step with the session: the slide on show and the pause.
 * `data-pnx-paused` on the root tells the stylesheet, layouts and scenes to hold every animation.
 */
export function deckFlows(
  env: Env,
  stage: HTMLElement,
  mode: Mode,
  session: PageSession,
): { sync(): void; stop(): void } {
  const nodes = Array.from(stage.querySelectorAll<HTMLElement>('.pnx-slide'));
  const driver = createFlowDriver(env, nodes, mode.isStatic || mode.print || mode.reduced);
  let was = false;
  return {
    sync: () => {
      const paused = motionPaused(session);
      env.doc.documentElement.toggleAttribute('data-pnx-paused', paused);
      if (paused !== was)
        env.doc.dispatchEvent(new env.win.CustomEvent(paused ? 'pnx:pause' : 'pnx:resume'));
      was = paused;
      driver.show(session.nav().slide, paused);
    },
    stop: driver.stop,
  };
}
