// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import type { Ctx } from './ctx';

/** The one-time banner under the top bar. Stays gone once dismissed (stored under `hints`). */
export function showIntroBanner(ctx: Ctx, onKeys: () => void): void {
  const { env, t, hints, layout } = ctx;
  if (hints.seen('intro')) return;
  const dismiss = (): void => {
    hints.mark('intro');
    layout.slots.banner.replaceChildren();
  };
  const ok = h(
    env.doc,
    'button',
    { type: 'button', class: 'pnx-btn pnx-small pnx-primary' },
    t('hint.gotIt'),
  );
  const keys = h(
    env.doc,
    'button',
    { type: 'button', class: 'pnx-btn pnx-small' },
    t('hint.showKeys'),
  );
  ok.addEventListener('click', dismiss);
  keys.addEventListener('click', () => {
    dismiss();
    onKeys();
  });
  layout.slots.banner.replaceChildren(
    h(
      env.doc,
      'div',
      { class: 'pnx-banner', role: 'region', 'aria-label': t('hint.views') },
      h(env.doc, 'span', {}, t('hint.views')),
      h(env.doc, 'span', { class: 'pnx-banner-actions' }, keys, ok),
    ),
  );
}
