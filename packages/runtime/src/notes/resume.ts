// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { PRESENT } from '../config/present';
import type { Location } from '../logic/hash';
import { timerStarted } from '../logic/timer';
import type { Ctx } from './ctx';

/**
 * Where the speaker page opens: the address wins, then the remembered slide (unless "Remember
 * last slide" is off). Neither starts the timer. A talk that opens in the middle without a
 * running timer offers the way back to slide 1.
 */
export function resumeTalk(ctx: Ctx, start: Location, remembered: number): void {
  const { session, settings, env, t, data, toast } = ctx;
  const keep = { keepTimer: true } as const;
  if (start.slide !== null) session.go({ t: 'goto', slide: start.slide, step: start.step }, keep);
  else if (
    settings.get('rememberSlide') === 'on' &&
    Number.isInteger(remembered) &&
    remembered > 0 &&
    remembered < data.slides.length
  )
    session.go({ t: 'goto', slide: remembered }, keep);
  env.clock.after(PRESENT.restoreToastDelayMs, () => {
    const at = session.nav().slide;
    if (at > 0 && !timerStarted(session.state().timer.v))
      toast.show(
        t('toast.restored', { n: at + 1 }),
        { label: t('toast.startOver'), run: () => session.go({ t: 'goto', slide: 0 }, keep) },
        PRESENT.restoreToastMs,
      );
  });
}
