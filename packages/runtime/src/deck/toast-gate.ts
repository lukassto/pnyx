// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Env } from '../dom/env';
import type { Toaster } from '../dom/toast';
import type { PageSession } from '../logic/session-types';

/**
 * The audience page stays free of chrome text. A toast shows only on a standalone deck: not while
 * the speaker page is connected (it shows its own feedback), not in fullscreen and not over a
 * blank screen. Anything already visible goes away the moment one of those becomes true.
 */
export function gateToasts(
  env: Env,
  real: Toaster,
  session: PageSession,
): Toaster & { sweep(): void } {
  const quiet = (): boolean =>
    session.status() === 'synced' ||
    session.state().blackout.v !== 'none' ||
    env.doc.fullscreenElement != null;
  const sweep = (): void => {
    if (quiet()) real.clear();
  };
  env.doc.addEventListener('fullscreenchange', sweep);
  return {
    show: (text, action, ms) => {
      if (!quiet()) real.show(text, action, ms);
    },
    clear: real.clear,
    sweep,
  };
}
