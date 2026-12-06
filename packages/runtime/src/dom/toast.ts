// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { h } from './h';
import type { Env } from './env';

interface ToastAction {
  readonly label: string;
  readonly run: () => void;
}

/** Short messages with an optional action such as undo. */
export interface Toaster {
  /** `ms` overrides the lifetime, undo toasts use a longer one. */
  show(text: string, action?: ToastAction, ms?: number): void;
  /** Remove the visible toast at once. */
  clear(): void;
}

/**
 * One live region. A new toast replaces the visible one, so rapid keys never stack up. The timer
 * pauses while the pointer or the keyboard focus is on the toast, so its action can be reached.
 */
export function createToaster(env: Env, host: HTMLElement): Toaster {
  let cancel: (() => void) | null = null;
  host.setAttribute('role', 'status');
  host.setAttribute('aria-live', 'polite');
  return {
    clear: () => {
      cancel?.();
      host.replaceChildren();
    },
    show: (text, action, ms = DEFAULTS.toastMs) => {
      cancel?.();
      const el = h(env.doc, 'div', { class: 'pnx-toast' }, h(env.doc, 'span', {}, text));
      if (action) {
        const b = h(env.doc, 'button', { type: 'button', class: 'pnx-toast-action' }, action.label);
        b.addEventListener('click', () => {
          cancel?.();
          el.remove();
          action.run();
        });
        el.append(b);
      }
      const arm = (): void => {
        cancel?.();
        cancel = env.clock.after(ms, () => el.remove());
      };
      for (const [on, off] of [
        ['pointerenter', 'pointerleave'],
        ['focusin', 'focusout'],
      ] as const) {
        el.addEventListener(on, () => cancel?.());
        el.addEventListener(off, arm);
      }
      host.replaceChildren(el);
      arm();
    },
  };
}
