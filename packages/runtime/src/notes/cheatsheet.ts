// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { PRESENT } from '../config/present';
import type { Translate } from '../dom/data';
import type { Env } from '../dom/env';
import { h } from '../dom/h';
import { KEY_GROUPS } from '../logic/keymap';
import { LOOK_FIELDS } from '../logic/look';
import { LOCAL_FIELDS } from '../logic/presenter';
import { rowMatches } from '../logic/settings-filter';
import type { SettingId, Settings } from '../logic/settings';
import { valueLabel } from './settings-look';
import { sicon } from './speaker-icons';

interface Help {
  readonly el: HTMLElement;
  toggle(force?: boolean): boolean;
  isOpen(): boolean;
}

/** One card of the sheet: a title and rows of keys with what they do. */
function card(env: Env, title: string, rows: readonly [string, string][]): HTMLElement {
  const dl = h(env.doc, 'dl', {});
  for (const [keys, label] of rows)
    dl.append(
      h(
        env.doc,
        'div',
        { class: 'pnx-sheet-row' },
        h(
          env.doc,
          'dt',
          {},
          ...keys
            .split(' ')
            .filter(Boolean)
            .map((k) => h(env.doc, 'kbd', {}, k)),
        ),
        h(env.doc, 'dd', {}, label),
      ),
    );
  return h(env.doc, 'section', { class: 'pnx-sheet-card' }, h(env.doc, 'h3', {}, title), dl);
}

/** The settings that differ from their defaults, as label and value, so the sheet shows what is set. */
function changed(t: Translate, settings: Settings): [string, string][] {
  return [...LOOK_FIELDS, ...LOCAL_FIELDS]
    .filter((f) => settings.raw(f.id as SettingId) !== null)
    .map((f) => [
      '',
      `${t(`set.${f.id}`)}: ${valueLabel(t, f.id, String(settings.get(f.id as SettingId)))}`,
    ]);
}

/** The overlay of the sheet: head with close, the search field, the cards and the lectern hint. */
function sheetBox(env: Env, t: Translate) {
  const { doc } = env;
  const search = h(doc, 'input', {
    type: 'search',
    class: 'pnx-sheet-input',
    placeholder: t('sheet.search'),
    'aria-label': t('sheet.search'),
    autocomplete: 'off',
  });
  const close = h(
    doc,
    'button',
    { type: 'button', class: 'pnx-btn pnx-ib', 'aria-label': t('help.close') },
    sicon(env, 'close'),
  );
  const cards = h(doc, 'div', { class: 'pnx-sheet-cards' });
  const box = h(
    doc,
    'div',
    { class: 'pnx-sheet-box', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('help.title') },
    h(doc, 'div', { class: 'pnx-sheet-head' }, h(doc, 'h2', {}, t('help.title')), close),
    h(doc, 'div', { class: 'pnx-sheet-field' }, sicon(env, 'search'), search),
    cards,
    h(doc, 'p', { class: 'pnx-note' }, t('help.lectern', { px: PRESENT.lecternPx })),
  );
  const el = h(doc, 'div', { class: 'pnx-sheet pnx-help', hidden: true }, box);
  return { el, search, close, cards };
}

/**
 * The keyboard cheat sheet of the speaker page: the keys grouped by area as cards, a search that
 * filters them as you type, the mouse gestures of docking, and the settings that are changed.
 * `?` opens it, Escape or a click outside closes it and gives the focus back.
 */
export function createCheatSheet(env: Env, t: Translate, settings: Settings): Help {
  const { doc } = env;
  const { el, search, close, cards } = sheetBox(env, t);
  const fill = (): void => {
    const groups = KEY_GROUPS.map((g) =>
      card(
        env,
        t(g.title),
        g.rows.filter((r) => r.page !== 'deck').map((r) => [r.keys, t(r.label)]),
      ),
    );
    const mouse = card(env, t('sheet.mouse'), [
      ['', t('sheet.drag')],
      ['', t('sheet.dblclick')],
      ['', t('sheet.lines')],
    ]);
    const set = changed(t, settings);
    cards.replaceChildren(
      ...groups,
      mouse,
      ...(set.length > 0 ? [card(env, t('sheet.changed'), set)] : []),
    );
    filter();
  };
  const filter = (): void => {
    for (const c of cards.querySelectorAll<HTMLElement>('.pnx-sheet-card')) {
      let any = false;
      for (const row of c.querySelectorAll<HTMLElement>('.pnx-sheet-row')) {
        row.hidden = !rowMatches(
          `${c.querySelector('h3')?.textContent ?? ''} ${row.textContent ?? ''}`,
          search.value,
        );
        any ||= !row.hidden;
      }
      c.hidden = !any;
    }
  };
  let before: HTMLElement | null = null;
  const toggle = (force?: boolean): boolean => {
    const open = force ?? el.hidden === true;
    if (open === !el.hidden) return open;
    el.hidden = !open;
    if (open) {
      before = doc.activeElement as HTMLElement | null;
      fill();
      search.focus();
    } else before?.focus?.();
    return open;
  };
  search.addEventListener('input', filter);
  close.addEventListener('click', () => toggle(false));
  // Escape closes from the search field too, where the page keys stand down.
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      toggle(false);
    } else if (e.target === search) e.stopPropagation();
  });
  el.addEventListener('pointerdown', (e) => e.target === el && toggle(false));
  return { el, toggle, isOpen: () => !el.hidden };
}
