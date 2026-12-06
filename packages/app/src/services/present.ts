// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Res } from '../errors';
import type { ServeDeps } from '../ports';
import { planWindow } from '../present/plan';
import type { WindowRequest } from '../present/plan';
import { createDeckWindow } from '../present/window';
import { devService } from './dev';
import type { DevInput } from './dev';

/** `dev` plus a deck window. The speaker page opens like `dev --open` does, so `open` means `speaker`. */
export interface PresentInput extends DevInput {
  readonly window: WindowRequest;
}

/**
 * Builds and serves like `dev`, opens the deck in its own window and, when that window has a
 * process we own, stops the server once the window is closed. Ctrl+C ends the window too.
 */
export async function presentService(
  deps: ServeDeps,
  input: PresentInput,
): Promise<Res<{ stopped: true }>> {
  const plan = planWindow(deps.windows, input.window, deps.opener !== undefined);
  if (!plan.ok) return plan;
  for (const line of plan.value.lines) input.report(line, false);
  const stop = new AbortController();
  const relay = (): void => {
    stop.abort();
  };
  if (input.signal.aborted) relay();
  else input.signal.addEventListener('abort', relay, { once: true });
  const deck = createDeckWindow(
    {
      launcher: deps.windows,
      opener: deps.opener,
      clock: deps.clock,
      report: input.report,
      onClosed: relay,
    },
    plan.value,
  );
  let opening: Promise<void> = Promise.resolve();
  try {
    return await devService(deps, {
      ...input,
      signal: stop.signal,
      announce: (info) => {
        input.announce(info);
        opening = deck.open(info.deckUrl);
      },
    });
  } finally {
    input.signal.removeEventListener('abort', relay);
    await opening;
    await deck.close();
  }
}
