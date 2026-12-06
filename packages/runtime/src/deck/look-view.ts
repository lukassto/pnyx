// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { applyLook } from '../dom/look';
import type { PageOverlay } from '../dom/ink';
import type { Look } from '../logic/look';
import type { MarksGate } from './marks-gate';

/**
 * Put the speaker's look on the deck page. Returns whether it changed, because the look arrives
 * with every heartbeat and the marks are redrawn only for a real change.
 */
export function createLookView(
  html: HTMLElement,
  overlay: PageOverlay,
  gate: MarksGate,
): (look: Look) => boolean {
  let last = '';
  return (look) => {
    const key = JSON.stringify(look);
    if (key === last) return false;
    last = key;
    applyLook(html, look);
    overlay.style(look);
    gate.look(look);
    return true;
  };
}
