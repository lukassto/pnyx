// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type { Env } from '../dom/env';
import { parseTransition } from '../logic/hooks';
import {
  type TransitionSpec,
  parseTransitionSpec,
  viewTransitionAllowed,
} from '../logic/transition';

interface ViewTransitionLike {
  readonly ready?: Promise<unknown>;
  readonly finished?: Promise<unknown>;
  readonly updateCallbackDone?: Promise<unknown>;
}
type VtDocument = Document & {
  startViewTransition?: (cb: () => void) => ViewTransitionLike | undefined;
};

interface TransitionPorts {
  /** The slide elements, by index. */
  readonly nodes: readonly HTMLElement[];
  /** The deck-wide transition from the viewport, used when a slide names none. */
  readonly fallback: string | null;
  /** No transitions at all: static, print or reduced motion. */
  readonly calm: boolean;
}

const isAllowed = (env: Env): boolean => {
  const doc = env.doc as VtDocument;
  return viewTransitionAllowed({
    framed: env.win.top !== env.win,
    visibility: doc.visibilityState,
    supported: typeof doc.startViewTransition === 'function',
  });
};

/** Marks the root for the stylesheet: style, direction and duration of the coming transition. */
function announce(env: Env, spec: TransitionSpec, forward: boolean): void {
  const root = env.doc.documentElement;
  root.setAttribute('data-pnx-vt', spec.style);
  root.setAttribute('data-pnx-dir', forward !== spec.flip ? 'forward' : 'back');
  root.style.setProperty('--pnx-vt-ms', `${DEFAULTS.transitionMs}ms`);
}

/** The transition of a move, or null when the move must not animate. */
function specFor(env: Env, p: TransitionPorts, from: number, slide: number) {
  if (slide === from || from < 0 || p.calm || !isAllowed(env)) return null;
  // A slide without its own transition takes the deck's, which may be a directed one such as `rise`.
  const spec = parseTransitionSpec(
    p.nodes[slide]?.getAttribute('data-transition') ?? p.fallback,
    parseTransition(p.fallback),
  );
  return spec.style === 'none' ? null : spec;
}

/**
 * Runs `change` for a move to `slide`, inside a view transition when the page allows one.
 * `from` is the slide on show before the move, or -1 for the first show.
 */
export function createSlideTransition(
  env: Env,
  p: TransitionPorts,
): (from: number, slide: number, change: () => void) => void {
  return (from, slide, change) => {
    const spec = specFor(env, p, from, slide);
    if (spec === null) return change();
    announce(env, spec, slide > from);
    const vt = (env.doc as VtDocument).startViewTransition?.(change);
    // A newer transition skips the one before it, which rejects these promises. That is normal when keys come fast.
    for (const q of [vt?.ready, vt?.finished, vt?.updateCallbackDone]) q?.catch(() => undefined);
  };
}
