// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type { Session } from '../logic/session-types';
import type { Settings } from '../logic/settings';

/** Called on every state change: drawings that are not kept go when the talk leaves their slide. */
export function leaveGuard(session: Session, settings: Settings): () => void {
  let last = session.nav().slide;
  return () => {
    const now = session.nav().slide;
    const left = last;
    last = now;
    if (now !== left && settings.get('keepDrawings') === 'off') session.clear(left);
  };
}

/** Neighbours a pen point averages with, from the smoothing setting. */
export const smoothingOf = (settings: Settings): number =>
  DEFAULTS.smoothing[settings.get('smoothing') as keyof typeof DEFAULTS.smoothing];
