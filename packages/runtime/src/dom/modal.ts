// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Env } from './env';

/** The state around a full-window layer: what is made inert behind it and where focus returns. */
export interface ModalScope {
  /** Make the page behind the layer inert and remember the focused element. */
  enter(): void;
  /** Undo `enter` and give the focus back, when that element is still on the page. */
  leave(): void;
}

/**
 * Keeps the keyboard and assistive technology inside a layer: the other children of the body
 * become inert, and closing the layer returns focus to where it was. Elements that were already
 * inert stay so, because they are not touched.
 */
export function createModalScope(env: Env, layer: HTMLElement): ModalScope {
  let before: HTMLElement | null = null;
  let held: HTMLElement[] = [];
  let entered = false;
  return {
    enter: () => {
      // A second open must not record the layer itself as the place to return to.
      if (entered) return;
      entered = true;
      const active = env.doc.activeElement as HTMLElement | null;
      before = active && active !== env.doc.body ? active : null;
      held = Array.from(env.doc.body.children).filter(
        (c): c is HTMLElement =>
          c !== layer &&
          c.tagName !== 'SCRIPT' &&
          c.tagName !== 'TEMPLATE' &&
          !c.hasAttribute('inert'),
      );
      held.forEach((c) => c.setAttribute('inert', ''));
    },
    leave: () => {
      if (!entered) return;
      entered = false;
      held.forEach((c) => c.removeAttribute('inert'));
      held = [];
      if (before?.isConnected) before.focus?.();
      before = null;
    },
  };
}
