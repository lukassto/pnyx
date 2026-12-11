// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { type Env, realEnv } from '../dom/env';
import { createServerTransport } from './server-transport';
import type { SourceLike } from './server-transport';
import { findToken } from './token';

/**
 * Entry of the sync script that `pnyx dev` and `pnyx serve` add to the pages they serve. It finds
 * the token, builds the server transport and hands it to the page runtime by an event.
 */
function main(env: Env, token: string): void {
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

/**
 * The streams stay open for the whole talk, so they start after the load event and once the
 * browser is idle: a stream opened during loading keeps the tab's loading indicator spinning.
 */
function afterLoad(): void {
  const env = realEnv(window);
  // The token is read now: the page replaces the address fragment with the slide once it boots.
  const token = findToken(env);
  if (token === null) return;
  const run = (): void => main(env, token);
  const idle = (window as { requestIdleCallback?: (fn: () => void, o: object) => void })
    .requestIdleCallback;
  const start = (): void => (idle ? idle(run, { timeout: 1000 }) : void setTimeout(run, 0));
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
}

afterLoad();
