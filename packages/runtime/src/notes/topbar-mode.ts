// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import { MODES } from '../logic/layout';
import type { Ctx } from './ctx';
import type { LayoutControl } from './layout-control';
import { anyIcon } from './bar-button';

/** The key that flips between the two modes. */
export const MODE_KEY = 'S';

/**
 * The mode switch of the bar: Notes first or Mark, one press each, and `S` flips between them.
 * While another arrangement is shown neither is pressed.
 */
export function createModeSwitch(ctx: Ctx, layout: LayoutControl): void {
  const { env, t, settings } = ctx;
  const host = h(env.doc, 'div', {
    class: 'pnx-mode',
    role: 'group',
    'aria-label': t('bar.mode'),
  });
  const buttons = MODES.map((mode) => {
    const b = h(
      env.doc,
      'button',
      {
        type: 'button',
        class: 'pnx-mode-btn',
        'data-mode': mode,
        'data-tip': t(`bar.mode.${mode}.tip`),
        'data-key': MODE_KEY,
        'aria-keyshortcuts': MODE_KEY,
      },
      anyIcon(ctx, mode === 'mark' ? 'slide' : 'notes'),
      h(env.doc, 'span', {}, t(`set.layout.${mode}`)),
    );
    b.addEventListener('click', () => {
      if (settings.get('layout') !== mode) layout.mode(mode);
    });
    return b;
  });
  host.append(...buttons);
  const sync = (): void =>
    buttons.forEach((b) => {
      const on = b.getAttribute('data-mode') === settings.get('layout');
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', String(on));
    });
  settings.subscribe((id) => {
    if (id === null || id === 'layout') sync();
  });
  sync();
  ctx.layout.slots.switcher.append(host);
}
