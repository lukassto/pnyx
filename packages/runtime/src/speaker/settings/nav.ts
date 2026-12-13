// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { btn, el, icon, mark } from '../kit/dom';
import type { Ui } from '../ui';
import { TABS, type TabId, tabKey } from './rows';

/** The sidebar of the settings: the mark and title, one button per tab, Reset all and Close. */
export function buildNav(
  ui: Ui,
  onTab: (id: TabId) => void,
  resetAll: () => void,
): { nav: HTMLElement; ind: HTMLElement } {
  const { doc, t } = ui;
  const ind = el(doc, 'span', { class: 'pnx-ui-navind' });
  const head = el(
    doc,
    'div',
    { class: 'hd' },
    el(doc, 'div', { class: 'pnx-ui-brand' }, mark(doc)),
    el(
      doc,
      'div',
      {},
      el(doc, 'b', {}, t('ui.settings.title')),
      el(doc, 'span', {}, t('ui.settings.subtitle')),
    ),
  );
  const nav = el(doc, 'nav', { class: 'pnx-ui-snav', role: 'tablist' }, head, ind);
  for (const [id, ic] of TABS) {
    const b = el(
      doc,
      'button',
      {
        type: 'button',
        class: 'pnx-ui-navb',
        role: 'tab',
        'data-tab': id,
        'aria-selected': 'false',
      },
      icon(doc, ic),
      t(tabKey(id)),
      el(doc, 'span', { class: 'cnt', hidden: true }),
    );
    b.addEventListener('click', () => onTab(id));
    nav.append(b);
  }
  nav.append(
    el(
      doc,
      'div',
      { class: 'foot' },
      btn(doc, '', [icon(doc, 'reset'), t('ui.settings.resetAll')], resetAll),
      btn(doc, 'ghost', [t('ui.settings.close'), el(doc, 'kbd', {}, 'Esc')], () => ui.ovl.close()),
    ),
  );
  return { nav, ind };
}
