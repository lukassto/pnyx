// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import type { Ctx } from './ctx';
import { sicon } from './speaker-icons';

/** The vertical tab list of the sections, keyboard operable, tied to the panel and its search. */
function sectionTabs(ctx: Ctx, sections: readonly HTMLElement[], search: HTMLInputElement) {
  const { env, t } = ctx;
  const { doc } = env;
  const tabs = sections.map((s, i) => {
    s.id ||= `pnx-set-section-${i}`;
    s.setAttribute('role', 'tabpanel');
    return h(
      doc,
      'button',
      { type: 'button', role: 'tab', class: 'pnx-section-chip', 'aria-controls': s.id },
      s.querySelector('h3')?.textContent ?? '',
    );
  });
  const nav = h(
    doc,
    'nav',
    {
      class: 'pnx-snav',
      role: 'tablist',
      'aria-orientation': 'vertical',
      'aria-label': t('set.sections'),
    },
    ...tabs,
  );
  const show = (at: number, focus = false): void => {
    tabs.forEach((c, i) => {
      c.classList.toggle('is-on', i === at);
      c.setAttribute('aria-selected', String(i === at));
      c.tabIndex = i === at ? 0 : -1;
      if (i === at && focus) c.focus();
    });
    sections.forEach((s, i) => s.toggleAttribute('data-off', i !== at));
  };
  let current = 0;
  const bind = (panel: HTMLElement): void => {
    tabs.forEach((c, i) => c.addEventListener('click', () => show((current = i))));
    nav.addEventListener('keydown', (e) => {
      const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      const to =
        e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? tabs.length - 1
            : step === undefined
              ? null
              : (current + step + tabs.length) % tabs.length;
      if (to === null) return;
      e.preventDefault();
      e.stopPropagation();
      show((current = to), true);
    });
    search.addEventListener('input', () =>
      panel.classList.toggle('is-searching', search.value !== ''),
    );
    show(0);
  };
  return { nav, bind };
}

/**
 * The head of the settings: the title, the search field and close, and a vertical tab list with one
 * tab per section. A tab shows its section alone; while a query is typed every section that
 * matches shows, so the search reaches across the tabs. Arrow keys, Home and End move between tabs.
 */
export function drawerHead(
  ctx: Ctx,
  sections: readonly HTMLElement[],
  close: () => void,
  title = ctx.t('set.title'),
  searchClass = 'pnx-drawer-search',
): {
  el: HTMLElement;
  nav: HTMLElement;
  search: HTMLInputElement;
  empty: HTMLElement;
  /** Tie the tabs to the panel that shows the sections. */
  bind(panel: HTMLElement): void;
} {
  const { env, t } = ctx;
  const { doc } = env;
  const search = h(doc, 'input', {
    type: 'search',
    class: `pnx-modal-search ${searchClass}`,
    placeholder: searchClass === 'pnx-drawer-search' ? t('set.search') : t('layouts.search'),
    'aria-label': searchClass === 'pnx-drawer-search' ? t('set.search') : t('layouts.search'),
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
  const { nav, bind } = sectionTabs(ctx, sections, search);
  const empty = h(doc, 'p', { class: 'pnx-sempty', hidden: true }, t('set.noMatch'));
  const el = h(
    doc,
    'div',
    { class: 'pnx-shead-bar' },
    h(doc, 'h2', {}, title),
    h(doc, 'div', { class: 'pnx-sfield' }, sicon(env, 'search'), search),
    // Last in the order, so opening the settings puts the focus into the search field.
    shut,
  );
  return { el, nav, search, empty, bind };
}
