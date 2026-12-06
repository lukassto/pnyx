// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { realEnv } from '../dom/env';
import { createServerTransport } from './server-transport';
import type { SourceLike } from './server-transport';
import { findToken } from './token';

/**
 * Entry of the sync script that `pnyx dev` and `pnyx serve` add to the pages they serve. It finds
 * the token, builds the server transport and hands it to the page runtime by an event.
 */
function main(): void {
  const env = realEnv(window);
  const token = findToken(env);
  if (token === null) return;
  const transport = createServerTransport({
    open: (url) => new EventSource(url) as unknown as SourceLike,
    post: async (url, body, bearer) =>
      (
        await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${bearer}` },
          body,
        })
      ).ok,
    clock: env.clock,
    random: Math.random,
    token,
  });
  // The script sits in <head>, so the page runtime is not listening yet: wait until it is.
  const hand = (): void =>
    void env.doc.dispatchEvent(new CustomEvent(DEFAULTS.transportEvent, { detail: transport }));
  if (env.doc.readyState === 'loading') env.doc.addEventListener('DOMContentLoaded', hand);
  else hand();
}

main();
