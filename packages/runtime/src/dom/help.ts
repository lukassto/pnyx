// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { PRESENT } from '../config/present';
import { KEY_GROUPS } from '../logic/keymap';
import type { PageKind } from '../logic/view';
import type { Translate } from './data';
import type { Env } from './env';
import { h } from './h';

/** The key table, generated from the key map so it cannot drift from what the keys do. */
function keyTable(env: Env, t: Translate, page: PageKind): HTMLElement {
  const root = h(env.doc, 'div', { class: 'pnx-keys' });
  for (const group of KEY_GROUPS) {
    const rows = group.rows.filter((r) => r.page === 'both' || r.page === page);
    if (rows.length === 0) continue;
    const dl = h(env.doc, 'dl', {});
    for (const row of rows)
      dl.append(
        h(env.doc, 'dt', {}, ...row.keys.split(' ').map((k) => h(env.doc, 'kbd', {}, k))),
        h(env.doc, 'dd', {}, t(row.label)),
      );
    root.append(h(env.doc, 'section', {}, h(env.doc, 'h3', {}, t(group.title)), dl));
  }
  return root;
}

export function createHelp(
  env: Env,
  t: Translate,
  page: PageKind,
): { el: HTMLElement; toggle(force?: boolean): boolean; isOpen(): boolean } {
  const close = h(env.doc, 'button', { type: 'button', class: 'pnx-btn' }, t('help.close'));
  const panel = h(
    env.doc,
    'div',
    { class: 'pnx-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('help.title') },
    h(env.doc, 'h2', {}, t('help.title')),
    keyTable(env, t, page),
    h(env.doc, 'p', { class: 'pnx-note' }, t('help.views')),
    h(env.doc, 'p', { class: 'pnx-note' }, t('help.clicker')),
    ...(page === 'deck' ? [h(env.doc, 'p', { class: 'pnx-note' }, t('help.corner'))] : []),
    ...(page === 'notes'
      ? [h(env.doc, 'p', { class: 'pnx-note' }, t('help.lectern', { px: PRESENT.lecternPx }))]
      : []),
    close,
  );
  const el = h(env.doc, 'div', { class: 'pnx-help', hidden: true }, panel);
  let before: HTMLElement | null = null;
  const toggle = (force?: boolean): boolean => {
    const open = force ?? el.hidden === true;
    if (open === !el.hidden) return open;
    el.hidden = !open;
    if (open) {
      before = env.doc.activeElement as HTMLElement | null;
      close.focus();
    } else before?.focus?.();
    return open;
  };
  close.addEventListener('click', () => toggle(false));
  // One focusable control: keep Tab inside the dialog instead of leaking to the page behind it.
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      close.focus();
    }
  });
  el.addEventListener('click', (e) => e.target === el && toggle(false));
  return { el, toggle, isOpen: () => !el.hidden };
}
