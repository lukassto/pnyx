// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type { Env } from '../dom/env';

const { server } = DEFAULTS;

const fromHash = (hash: string): string | null =>
  new URLSearchParams(hash.replace(/^#/, '')).get('token');

/**
 * The bearer token of the server, in this order: the address fragment `#token=` (the link the
 * terminal printed) and the tab's session storage (the fragment is replaced by the slide id). The
 * server never sends the token over HTTP, so there is no third source. Never stored beyond the tab.
 */
export function findToken(env: Env): string | null {
  const keep = (token: string): string => {
    try {
      env.win.sessionStorage.setItem(server.tokenKey, token);
    } catch {
      // Storage can be blocked. The token still works for this page load.
    }
    return token;
  };
  const hash = fromHash(env.win.location.hash);
  if (hash !== null && hash !== '') return keep(hash);
  try {
    const stored = env.win.sessionStorage.getItem(server.tokenKey);
    if (stored !== null && stored !== '') return stored;
  } catch {
    // No stored token: the page was not opened from the printed link.
  }
  return null;
}
