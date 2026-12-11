// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import type { PanelId } from '../logic/layout-tree';
import type { SettingId } from '../logic/settings';
import type { Ctx } from './ctx';
import type { LayoutControl } from './layout-control';
import type { PanelState } from './topbar-menu';

/** Each panel with the setting that switches it on or off. */
const PANELS: readonly [PanelId, SettingId][] = [
  ['current', 'showCurrent'],
  ['next', 'nextPreview'],
  ['notes', 'showNotes'],
  ['slides', 'showSlides'],
  ['timer', 'showTimer'],
];

/**
 * The Panels tab: every panel with a switch to show or hide it and a button to minimise or give it
 * back, then Restore all panels and Swap the sides. Refilled each time the modal opens and on change.
 */
export function panelRows(
  ctx: Ctx,
  layout: LayoutControl,
  state: PanelState,
): { el: HTMLElement; fill(): void } {
  const { env, t, settings } = ctx;
  const rows = h(env.doc, 'div', { class: 'pnx-lpanels' });
  const btn = (label: string, run: () => void, cls = 'pnx-btn pnx-small'): HTMLButtonElement => {
    const b = h(env.doc, 'button', { type: 'button', class: cls }, label);
    b.addEventListener('click', run);
    return b;
  };
  const fill = (): void => {
    const off = state.off();
    const min = state.minimized();
    rows.replaceChildren(
      ...PANELS.map(([p, id]) => {
        const shown = !off.some((o) => o.panel === p);
        const toggle = h(
          env.doc,
          'button',
          {
            type: 'button',
            role: 'switch',
            class: 'pnx-toggle',
            'aria-checked': String(shown),
            'aria-label': t(`dock.panel.${p}`),
          },
          h(env.doc, 'span', { class: 'pnx-switch-knob' }),
        );
        toggle.addEventListener('click', () => {
          if (!shown) return void off.find((o) => o.panel === p)?.show();
          if (id === 'showCurrent' || id === 'nextPreview' || id === 'showNotes')
            layout.togglePanel(id);
          else settings.write(id, 'off');
        });
        const isMin = min.includes(p);
        return h(
          env.doc,
          'div',
          { class: 'pnx-srow', 'data-panel': p },
          h(env.doc, 'span', { class: 'pnx-slabel' }, t(`dock.panel.${p}`)),
          btn(
            t(isMin ? 'dock.restorePanel' : 'dock.minimize', { panel: t(`dock.panel.${p}`) }),
            () => (isMin ? state.restore([p]) : state.minimize([p])),
          ),
          toggle,
        );
      }),
      h(
        env.doc,
        'div',
        { class: 'pnx-srow pnx-lactions' },
        btn(t('menu.restoreAll'), state.restoreAll),
        btn(t('menu.layoutSwap'), layout.swap),
        btn(t('menu.layoutReset'), layout.reset),
      ),
    );
  };
  settings.subscribe((id) => {
    if (id === null || /^show|nextPreview|minimized/.test(id)) fill();
  });
  fill();
  return {
    el: h(
      env.doc,
      'section',
      { class: 'pnx-ssection' },
      h(env.doc, 'h3', {}, t('menu.panels')),
      rows,
    ),
    fill,
  };
}
