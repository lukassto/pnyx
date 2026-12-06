// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Env } from '../dom/env';
import { h } from '../dom/h';
import type { Session } from '../logic/session-types';

/** The empty elements of the timer area, assembled; the pause button toggles the session timer. */
export function createTimerDom(env: Env, session: Session) {
  const { doc } = env;
  const total = h(doc, 'span', { class: 'pnx-total' });
  const plan = h(doc, 'span', { class: 'pnx-plan' });
  const slideClock = h(doc, 'span', { class: 'pnx-slide-clock' });
  const chip = h(doc, 'span', { class: 'pnx-chip' });
  const why = h(doc, 'span', { class: 'pnx-pace-why' });
  const pause = h(doc, 'button', { type: 'button', class: 'pnx-btn pnx-ib pnx-pause' });
  pause.addEventListener('click', () => session.timer('toggle'));
  const el = h(
    doc,
    'div',
    { class: 'pnx-timers' },
    pause,
    h(doc, 'div', { class: 'pnx-clock' }, h(doc, 'span', {}, total, plan), slideClock),
    h(doc, 'div', { class: 'pnx-pace' }, chip, why),
  );
  return { el, total, plan, slideClock, chip, why, pause };
}
