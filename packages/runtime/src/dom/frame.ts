// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type { Env } from './env';
import { h } from './h';

/** What a frame is for: a player of a video site, or an app that the presenter shows. */
export type FrameKind = 'video' | 'demo';

/**
 * True when the address is on an origin that the build allowed. The page policy already refuses
 * every other frame, this check keeps the runtime from even trying, and from trusting an attribute
 * that a script of the deck could have changed.
 */
export function isAllowedFrame(url: string, hosts: readonly string[], base: string): boolean {
  try {
    const parsed = new URL(url, base);
    // The server that shows the deck must never be framed by it: the deck would load its own files as a page.
    if (parsed.origin === new URL(base).origin) return false;
    return parsed.username === '' && parsed.password === '' && hosts.includes(parsed.origin);
  } catch {
    return false;
  }
}

/** The frame element with the sandbox, the permissions and the referrer rule of its kind. */
export function createFrame(env: Env, kind: FrameKind, url: string, title: string): HTMLElement {
  const rule = DEFAULTS.frames[kind];
  return h(env.doc, 'iframe', {
    src: url,
    title,
    sandbox: rule.sandbox,
    allow: rule.allow,
    referrerpolicy: rule.referrerpolicy,
    class: `pnx-frame-${kind}`,
  });
}
