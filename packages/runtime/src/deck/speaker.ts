// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type { Env } from '../dom/env';

/**
 * Open the speaker page. Browsers only allow `window.open` inside a user gesture, so call this
 * from a key or click handler. Returns false when the pop-up was blocked.
 */
export function openSpeaker(env: Env, slide: number): boolean {
  try {
    const url = new URL(DEFAULTS.speaker.page, env.win.location.href);
    url.hash = String(slide + 1);
    const w = env.win.open(url.href, DEFAULTS.speaker.name, DEFAULTS.speaker.features);
    if (!w) return false;
    w.focus?.();
    return true;
  } catch {
    return false;
  }
}
