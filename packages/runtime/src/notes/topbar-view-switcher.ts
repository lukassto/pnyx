// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { h } from '../dom/h';
import type { ViewMode } from '../logic/view';
import type { Ctx } from './ctx';

export interface ViewSwitcher {
  /** Mark the button of `mode` as pressed. */
  select(mode: ViewMode): void;
}

/** The segmented buttons that choose between the speaker views, in their own group (it sits in the present menu). */
export function createViewSwitcher(
  ctx: Ctx,
  onView: (mode: ViewMode) => void,
): ViewSwitcher & { readonly el: HTMLElement } {
  const { doc } = ctx.env;
  const { t } = ctx;
  const buttons = DEFAULTS.views.map((mode) => {
    const b = h(
      doc,
      'button',
      { type: 'button', class: 'pnx-seg', 'data-view': mode, title: t(`view.${mode}.tip`) },
      t(`view.${mode}`),
    );
    b.addEventListener('click', () => onView(mode));
    return b;
  });
  const host = h(doc, 'div', { class: 'pnx-switch' });
  host.setAttribute('role', 'group');
  host.setAttribute('aria-label', t('view.label'));
  host.append(...buttons);
  return {
    el: host,
    select: (mode) =>
      buttons.forEach((b) => {
        const on = b.getAttribute('data-view') === mode;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', String(on));
      }),
  };
}
