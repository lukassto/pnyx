// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type { Env } from '../dom/env';
import type { PageOverlay } from '../dom/ink';
import type { PageSession, SessionEvent } from '../logic/session-types';
import type { Settings } from '../logic/settings';

type Draft = Extract<SessionEvent, { t: 'draft' }>;

/** Shows the mark the speaker is currently drawing. */
export interface DraftView {
  show(e: Draft): void;
}

/**
 * The mark the speaker is drawing, shown as the pin ghost and the growing box. It is shown only when
 * both mark settings allow it, and dropped when the speaker discards it or goes quiet.
 */
export function createDraftView(
  env: Env,
  overlay: PageOverlay,
  session: PageSession,
  settings: Settings,
): DraftView {
  let off: (() => void) | null = null;
  const show = (e: Draft): void => {
    off?.();
    const on =
      e.on &&
      e.slide === session.nav().slide &&
      settings.get('mirrorMarks') === 'on' &&
      settings.get('mirrorLive') === 'on';
    overlay.ghost(on && e.kind === 'pin' ? e.a : null);
    const [x, y] = [Math.min(e.a[0], e.b[0]), Math.min(e.a[1], e.b[1])];
    const w = Math.abs(e.b[0] - e.a[0]);
    const h = Math.abs(e.b[1] - e.a[1]);
    overlay.region(on && e.kind === 'box' ? { x, y, w, h } : null, '', true);
    // A speaker page that closes mid-drag must not leave the box behind.
    if (on) off = env.clock.after(DEFAULTS.pointerHideMs, () => show({ ...e, on: false }));
  };
  return { show };
}
