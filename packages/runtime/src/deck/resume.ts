// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { PRESENT } from '../config/present';
import type { Translate } from '../dom/data';
import { type Env, readStore } from '../dom/env';
import type { Toaster } from '../dom/toast';
import { type Location, parseLocation } from '../logic/hash';
import type { PageSession } from '../logic/session-types';
import type { Settings } from '../logic/settings';
import type { TbData } from '../types';

/**
 * Where the deck opens: the address wins, then the remembered slide (unless "Remember last slide"
 * is off). Neither starts the timer. A connected speaker page shows the way back to slide 1
 * itself, so the audience page waits a moment to see whether one answers before it says anything.
 */
export function openAt(
  env: Env,
  d: { data: TbData; session: PageSession; settings: Settings; toast: Toaster; t: Translate },
  lastKey: string,
): Location {
  const { data, session, settings, toast, t } = d;
  const start = parseLocation(env.win.location.search, env.win.location.hash, data.slides);
  const remembered = Number(readStore(env, lastKey));
  const keep = { keepTimer: true } as const;
  if (start.slide !== null) session.go({ t: 'goto', slide: start.slide, step: start.step }, keep);
  else if (
    settings.get('rememberSlide') === 'on' &&
    Number.isInteger(remembered) &&
    remembered > 0 &&
    remembered < data.slides.length
  ) {
    session.go({ t: 'goto', slide: remembered }, keep);
    env.clock.after(PRESENT.restoreToastDelayMs, () =>
      toast.show(
        t('toast.restored', { n: remembered + 1 }),
        { label: t('toast.startOver'), run: () => session.go({ t: 'goto', slide: 0 }, keep) },
        PRESENT.restoreToastMs,
      ),
    );
  }
  return start;
}
