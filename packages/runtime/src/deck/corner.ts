// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type { Env } from '../dom/env';
import { createReveal } from '../logic/reveal';

/**
 * Keeps the deck controls out of sight until the pointer visits the corner that holds them, a
 * touch taps it, or keyboard focus enters them. The page tells the stylesheet through
 * `data-pnx-reveal`. The stylesheet decides whether it applies (`data-pnx-controls`).
 */
export function bindCorner(env: Env, chrome: HTMLElement): () => void {
  const { win, doc } = env;
  const html = doc.documentElement;
  const reveal = createReveal(
    env.clock,
    () => ({
      width: win.innerWidth,
      height: win.innerHeight,
      // The controls sit opposite the pnyx mark, see css/90-speaker-tail.css.
      side: html.getAttribute('data-pnx-mark') === 'bottom-right' ? 'left' : 'right',
    }),
    DEFAULTS.controls,
    (s) => html.setAttribute('data-pnx-reveal', s),
  );
  const stop = new AbortController();
  const { signal } = stop;
  const bar = chrome.querySelector('.pnx-controls');
  win.addEventListener('pointermove', (e) => reveal.move(e.clientX, e.clientY), { signal });
  // In the capture phase, so a tap on the corner never also turns the slide.
  win.addEventListener(
    'pointerup',
    (e) => {
      const touch = e.pointerType === 'touch' && !(e.target as Element).closest('.pnx-controls');
      if (touch && html.getAttribute('data-pnx-controls') === 'corner')
        if (reveal.tap(e.clientX, e.clientY)) e.stopPropagation();
    },
    { signal, capture: true },
  );
  doc.addEventListener('mouseout', (e) => e.relatedTarget === null && reveal.leave(), { signal });
  const hold = (why: 'hover' | 'focus', on: boolean) => () => reveal.hold(why, on);
  // The handle only opens the controls. The controls themselves keep the hold while hovered, so a
  // handle that goes inert under the pointer can never leave them pinned.
  chrome.querySelector('.pnx-handle')?.addEventListener(
    'pointerenter',
    () => {
      reveal.hold('hover', true);
      reveal.hold('hover', false);
    },
    { signal },
  );
  bar?.addEventListener('pointerenter', hold('hover', true), { signal });
  bar?.addEventListener('pointerleave', hold('hover', false), { signal });
  // A click leaves focus on a button without a ring: only the keyboard pins the controls open.
  bar?.addEventListener(
    'focusin',
    (e) => (e.target as Element).matches(':focus-visible') && reveal.hold('focus', true),
    { signal },
  );
  bar?.addEventListener('focusout', hold('focus', false), { signal });
  return () => stop.abort();
}
