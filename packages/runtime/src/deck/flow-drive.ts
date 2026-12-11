// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Mode } from '../dom/data';
import type { Env } from '../dom/env';
import { startFlowTicker } from '../logic/flow-tick';
import type { FlowTicker } from '../logic/flow-tick';
import type { PageSession } from '../logic/session-types';
import { timerStarted } from '../logic/timer';

/** The self-moving lights of `steps` slides with `drive: auto`. */
export interface FlowDriver {
  /** The slide on show and whether the speaker's timer is paused. */
  show(slide: number, timerPaused: boolean): void;
  stop(): void;
}

const MIN_MS = 800;
const MAX_MS = 6000;

/** The interval written by the renderer, clamped again because the page is data. */
function intervalOf(el: Element): number {
  const ms = Number(el.getAttribute('data-interval'));
  return Number.isFinite(ms) ? Math.min(MAX_MS, Math.max(MIN_MS, ms)) : MIN_MS * 2;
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
    const flows = nodes[slide]?.querySelectorAll('.pnx-wrap[data-drive="auto"]') ?? [];
    running = Array.from(flows, (el) => {
      const count = el.querySelectorAll('.pnx-flow > li').length;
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
 * The flows of the deck page, kept in step with the session: the slide on show and whether the
 * speaker's timer is paused (it ran and stands still now).
 */
export function deckFlows(
  env: Env,
  stage: HTMLElement,
  mode: Mode,
  session: PageSession,
): { sync(): void; stop(): void } {
  const nodes = Array.from(stage.querySelectorAll<HTMLElement>('.pnx-slide'));
  const driver = createFlowDriver(env, nodes, mode.isStatic || mode.print || mode.reduced);
  return {
    sync: () => {
      const t = session.state().timer.v;
      driver.show(session.nav().slide, timerStarted(t) && !t.running);
    },
    stop: driver.stop,
  };
}
