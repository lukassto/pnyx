// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type { PageSession } from '../logic/session-types';
import { type PageKind, type Tab, type ViewMode, pageOf, viewUrl } from '../logic/view';
import { readStore, writeStore } from './env';
import type { Env } from './env';

const handoffKey = (deckId: string): string =>
  `${DEFAULTS.storagePrefix}:${deckId}:${DEFAULTS.storeKeys.handoff}`;

/**
 * Go to a view. Inside the same page only the address changes (`onSame` swaps the layout).
 * Across pages the state travels in a short-lived storage entry, so the timer and the drawings
 * survive when no other window is open to hand them over.
 */
export function goView(
  env: Env,
  session: PageSession,
  deckId: string,
  page: PageKind,
  mode: ViewMode,
  opts: { tab?: Tab; onSame?: (url: string) => void } = {},
): void {
  const url = viewUrl(env.win.location.href, mode, opts.tab);
  if (pageOf(mode) === page) {
    try {
      env.win.history.replaceState(null, '', url);
    } catch {
      // Sandboxed frames refuse it. The layout still switches.
    }
    opts.onSame?.(url);
    return;
  }
  const snap = session.snapshot();
  if (snap !== null)
    writeStore(env, handoffKey(deckId), JSON.stringify({ ts: env.clock.now(), state: snap }));
  try {
    env.win.location.assign(url);
  } catch {
    // Navigation blocked: stay on this page.
  }
}

/** Take the state the previous page left, if it is fresh. Always removes the entry. */
export function takeHandoff(env: Env, session: PageSession, deckId: string): boolean {
  const key = handoffKey(deckId);
  const raw = readStore(env, key);
  if (raw === null) return false;
  try {
    env.storage?.removeItem?.(key);
    const { ts, state } = JSON.parse(raw) as { ts: number; state: string };
    return env.clock.now() - ts <= DEFAULTS.view.handoffMs && session.adopt(state);
  } catch {
    return false;
  }
}
