// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { createFrame } from '../dom/frame';
import type { Translate } from '../dom/data';
import type { Env } from '../dom/env';
import { h } from '../dom/h';

/** The address without the scheme, as the presenter would say it. */
const shown = (url: string): string => url.replace(/^https?:\/\//, '');

/** The page of a demo above the deck, with a bar of the deck's own that always shows the way back. */
export interface DemoOverlay {
  open(url: string, title: string): void;
  close(): void;
  isOpen(): boolean;
}

/**
 * The frame exists only while the demo is open, so its app stops polling when it closes. The bar
 * belongs to the deck document: once the presenter clicks into the app, keys go to the frame, so
 * the way back cannot depend on a key press there.
 */
export function createDemoOverlay(env: Env, t: Translate, back: () => void): DemoOverlay {
  let root: HTMLElement | null = null;
  return {
    isOpen: () => root !== null,
    open: (url, title) => {
      if (root !== null) return;
      const button = h(
        env.doc,
        'button',
        { type: 'button', class: 'pnx-btn pnx-demo-back' },
        t('media.back'),
      );
      button.addEventListener('click', back);
      // Most sites refuse a frame and the browser cannot say so, so the way out is always on the bar.
      const out = h(
        env.doc,
        'a',
        { class: 'pnx-demo-out', href: url, target: '_blank', rel: 'noopener noreferrer' },
        t('media.openWindow'),
      );
      root = h(
        env.doc,
        'div',
        { class: 'pnx-demo-overlay', role: 'dialog', 'aria-label': title },
        h(
          env.doc,
          'div',
          { class: 'pnx-demo-bar' },
          button,
          h(env.doc, 'span', {}, title),
          h(env.doc, 'code', { class: 'pnx-demo-url' }, shown(url)),
          out,
        ),
        createFrame(env, 'demo', url, title),
      );
      env.doc.body.append(root);
      button.focus();
    },
    close: () => {
      root?.remove();
      root = null;
    },
  };
}
