// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ENV_SPEAKER_TOAST_HOVER_MS, ENV_SPEAKER_TOAST_LIFE_MS } from '../../config/generated';
import { btn, el } from './dom';
import type { Kit } from './host';

/** Options of one toast. */
interface ToastOptions {
  /** Shows an Undo button that runs this and closes the toast. */
  readonly undo?: () => void;
  /** Another action button, such as Start over. */
  readonly action?: { readonly label: string; readonly run: () => void };
}

/** Show a toast; returns a function that closes it. */
export type ShowToast = (msg: string, o?: ToastOptions) => () => void;

const STACK = 4;
const LEAVE_MS = 400;

/** Stacked toasts: newest in front, a few visible, hover pauses the close timer. */
export function createToasts(kit: Kit): ShowToast {
  const { doc, clock, toastsEl, t } = kit;
  const live: HTMLElement[] = [];
  const place = (): void => {
    live.slice(0, STACK).forEach((node, i) => {
      if (node.classList.contains('enter')) return;
      node.style.transform = `translateY(${-i * 12}px) scale(${1 - i * 0.05})`;
      node.style.opacity = i > 2 ? '0' : '1';
      node.style.zIndex = String(10 - i);
    });
  };
  return (msg, o = {}) => {
    const node = el(doc, 'div', { class: 'pnx-ui-toast enter' }, el(doc, 'span', {}, msg));
    let stopTimer: () => void = () => undefined;
    const close = (): void => {
      stopTimer();
      const i = live.indexOf(node);
      if (i < 0) return;
      live.splice(i, 1);
      node.classList.add('enter');
      place();
      clock.after(LEAVE_MS, () => {
        node.remove();
      });
    };
    const { undo } = o;
    if (undo) {
      const run = (): void => {
        undo();
        close();
      };
      node.append(btn(doc, 'sm', [t('ui.undo'), el(doc, 'kbd', {}, 'Z')], run));
    }
    const { action } = o;
    if (action)
      node.append(
        btn(doc, 'sm', action.label, () => {
          action.run();
          close();
        }),
      );
    toastsEl.append(node);
    live.unshift(node);
    place();
    kit.env.win.requestAnimationFrame(() => {
      node.classList.remove('enter');
      place();
    });
    stopTimer = clock.after(ENV_SPEAKER_TOAST_LIFE_MS, close);
    node.addEventListener('mouseenter', () => {
      stopTimer();
    });
    node.addEventListener('mouseleave', () => {
      stopTimer = clock.after(ENV_SPEAKER_TOAST_HOVER_MS, close);
    });
    return close;
  };
}
