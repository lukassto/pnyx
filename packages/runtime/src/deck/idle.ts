// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Env } from '../dom/env';
import type { Chrome } from './chrome';
import type { DeckInput } from './prefs';

/** Shows the controls and the cursor on activity and hides them again after the configured rest. */
export function createIdleWatcher(
  env: Env,
  chrome: Pick<Chrome, 'setIdle' | 'setCursorIdle'>,
  input: Pick<DeckInput, 'chromeMs' | 'cursorMs'>,
): () => void {
  let idleOff: (() => void) | null = null;
  let cursorOff: (() => void) | null = null;
  return () => {
    chrome.setIdle(false);
    chrome.setCursorIdle(false);
    idleOff?.();
    cursorOff?.();
    const { chromeMs, cursorMs } = input;
    idleOff = chromeMs === null ? null : env.clock.after(chromeMs, () => chrome.setIdle(true));
    cursorOff =
      cursorMs === null ? null : env.clock.after(cursorMs, () => chrome.setCursorIdle(true));
  };
}
