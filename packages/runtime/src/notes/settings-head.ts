// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import type { Ctx } from './ctx';
import { sicon } from './speaker-icons';

/** The head of the settings drawer: title, close, the search field and a chip for each section. */
export function drawerHead(
  ctx: Ctx,
  sections: readonly HTMLElement[],
  close: () => void,
): { el: HTMLElement; search: HTMLInputElement; empty: HTMLElement } {
  const { env, t } = ctx;
  const { doc } = env;
  const search = h(doc, 'input', {
    type: 'search',
    class: 'pnx-drawer-search',
    placeholder: t('set.search'),
    'aria-label': t('set.search'),
    autocomplete: 'off',
  });
  // The page keys must not fire while the presenter types a query.
  search.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') e.stopPropagation();
  });
  const shut = h(
    doc,
    'button',
    { type: 'button', class: 'pnx-btn pnx-ib', 'aria-label': t('help.close') },
    sicon(env, 'close'),
  );
  shut.addEventListener('click', close);
  const chips = sections.map((s) => {
    const b = h(
      doc,
      'button',
      { type: 'button', class: 'pnx-schip' },
      s.querySelector('h3')?.textContent ?? '',
    );
    b.addEventListener('click', () => s.scrollIntoView({ block: 'start', behavior: 'smooth' }));
    return b;
  });
  const empty = h(doc, 'p', { class: 'pnx-sempty', hidden: true }, t('set.noMatch'));
  const el = h(
    doc,
    'div',
    { class: 'pnx-shead-bar' },
    h(doc, 'h2', {}, t('set.title')),
    h(doc, 'div', { class: 'pnx-sfield' }, sicon(env, 'search'), search),
    h(doc, 'nav', { class: 'pnx-snav', 'aria-label': t('set.sections') }, ...chips),
    // Last in the order, so opening the drawer puts the focus into the search field.
    shut,
  );
  return { el, search, empty };
}
