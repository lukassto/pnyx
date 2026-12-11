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
  /** No transitions at all: static or print. */
  readonly calm: boolean;
  /** Reduced motion: every kind becomes one short cross-fade. */
  readonly reduced?: boolean;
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

/** What reduced motion keeps of every transition: one short cross-fade. */
const FADE: TransitionSpec = { style: 'fade', flip: false };

/** The transition of a move, or null when the move must not animate. */
function specFor(env: Env, p: TransitionPorts, from: number, slide: number) {
  if (slide === from || from < 0 || p.calm || !isAllowed(env)) return null;
  // A slide without its own transition takes the deck's, which may be a directed one such as `rise`.
  const spec = parseTransitionSpec(
    p.nodes[slide]?.getAttribute('data-transition') ?? p.fallback,
    parseTransition(p.fallback),
  );
  if (spec.style === 'none') return null;
  return p.reduced === true ? FADE : spec;
}

/** A morph id as the runtime reads it back: the renderer wrote a slug, the page is still data. */
const MORPH_ID = /^[a-z0-9]+(?:-[a-z0-9]+){0,15}$/;

/**
 * Names the elements of one slide that carry `data-pnx-morph` (scene nodes) or `data-morph`
 * (sanitized HTML), so the view transition pairs
 * them with the same names on the other slide. Only one slide is named at a time, because a
 * name must be unique in the page. `on: false` clears the names.
 */
function nameMorphs(slide: HTMLElement | undefined, on: boolean): void {
  slide?.querySelectorAll<HTMLElement>('[data-pnx-morph],[data-morph]').forEach((el) => {
    const id = el.getAttribute('data-pnx-morph') ?? el.getAttribute('data-morph') ?? '';
    el.style.setProperty('view-transition-name', on && MORPH_ID.test(id) ? `pnx-m-${id}` : 'none');
  });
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
    const morph = spec.style === 'morph';
    if (morph) nameMorphs(p.nodes[from], true);
    const vt = (env.doc as VtDocument).startViewTransition?.(() => {
      if (morph) nameMorphs(p.nodes[from], false);
      change();
      if (morph) nameMorphs(p.nodes[slide], true);
    });
    const settle = (): void => {
      if (morph) nameMorphs(p.nodes[slide], false);
    };
    vt?.finished?.then(settle, settle);
    // A newer transition skips the one before it, which rejects these promises. That is normal when keys come fast.
    for (const q of [vt?.ready, vt?.finished, vt?.updateCallbackDone]) q?.catch(() => undefined);
  };
}
