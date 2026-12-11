// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import type { Ctx } from './ctx';
import { sicon } from './speaker-icons';

/** How long a section the chips jumped to stays highlighted, and how near the top a section counts as current. */
const TARGET_MS = 900;
const SPY_PX = 24;
const PIN_MS = 600;

/** The row of section chips. A wheel turns it sideways, so the chips past its edge are reachable with a mouse. */
function chipNav(ctx: Ctx, chips: readonly HTMLElement[]): HTMLElement {
  const nav = h(
    ctx.env.doc,
    'nav',
    { class: 'pnx-snav', 'aria-label': ctx.t('set.sections') },
    ...chips,
  );
  nav.addEventListener(
    'wheel',
    (e) => {
      if (e.deltaY === 0) return;
      e.preventDefault();
      nav.scrollLeft += e.deltaY;
    },
    { passive: false },
  );
  return nav;
}

/** The head of the settings drawer: title, close, the search field and a chip for each section. */
export function drawerHead(
  ctx: Ctx,
  sections: readonly HTMLElement[],
  close: () => void,
): {
  el: HTMLElement;
  search: HTMLInputElement;
  empty: HTMLElement;
  /** Tie the chips to the scrolling body: a click scrolls there, scrolling marks the chip. */
  bind(body: HTMLElement): void;
} {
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
  const chips = sections.map((s) =>
    h(
      doc,
      'button',
      { type: 'button', class: 'pnx-section-chip' },
      s.querySelector('h3')?.textContent ?? '',
    ),
  );
  const mark = (at: number): void =>
    chips.forEach((c, i) => {
      c.classList.toggle('is-on', i === at);
      c.setAttribute('aria-current', String(i === at));
      if (i === at) c.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    });
  const bind = (body: HTMLElement): void => {
    const topOf = (s: HTMLElement): number =>
      s.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop;
    chips.forEach((c, i) =>
      c.addEventListener('click', () => {
        const s = sections[i]!;
        pinned = env.clock.now() + PIN_MS;
        body.scrollTo?.({ top: Math.max(0, topOf(s) - 4) });
        mark(i);
        s.classList.add('is-target');
        env.clock.after(TARGET_MS, () => s.classList.remove('is-target'));
      }),
    );
    // Scroll-spy: the chip of the section at the top of the body is the active one.
    let pinned = 0;
    body.addEventListener('scroll', () => {
      // A jump from a chip keeps that chip, also for the last sections, which cannot reach the top.
      if (env.clock.now() < pinned) return;
      let at = 0;
      sections.forEach((s, i) => {
        if (!s.hidden && topOf(s) - body.scrollTop <= SPY_PX) at = i;
      });
      mark(at);
    });
    mark(0);
  };
  const empty = h(doc, 'p', { class: 'pnx-sempty', hidden: true }, t('set.noMatch'));
  const nav = chipNav(ctx, chips);
  const el = h(
    doc,
    'div',
    { class: 'pnx-shead-bar' },
    h(doc, 'h2', {}, t('set.title')),
    h(doc, 'div', { class: 'pnx-sfield' }, sicon(env, 'search'), search),
    nav,
    // Last in the order, so opening the drawer puts the focus into the search field.
    shut,
  );
  return { el, search, empty, bind };
}
