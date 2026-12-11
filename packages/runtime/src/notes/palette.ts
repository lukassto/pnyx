// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import { type Command, rankCommands, remember } from '../logic/palette';
import type { Ctx } from './ctx';
import { sicon } from './speaker-icons';

export interface Palette {
  open(query?: string): void;
  close(): void;
  isOpen(): boolean;
}

/** How many matches the list shows at once; the query narrows the rest. */
const SHOWN = 60;

function readRecent(ctx: Ctx): string[] {
  try {
    const v: unknown = JSON.parse(ctx.settings.get('paletteRecent') || '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/** One row of the list: the group (or Recent), the label and the key. */
function paletteItem(ctx: Ctx, c: Command, i: number, recent: boolean): HTMLElement {
  const { doc } = ctx.env;
  const li = h(
    doc,
    'li',
    { role: 'option', id: `pnx-pal-${i}`, class: 'pnx-palette-item' },
    h(doc, 'span', { class: 'pnx-palette-group' }, recent ? ctx.t('pal.recent') : c.group),
    h(doc, 'span', { class: 'pnx-palette-label' }, c.label),
    c.keys === undefined ? null : h(doc, 'kbd', {}, c.keys),
  );
  // The input keeps the focus while the pointer chooses a row.
  li.addEventListener('pointerdown', (e) => e.preventDefault());
  return li;
}

/** The overlay of the palette: the search field, the list and the line that says what keys do. */
function paletteBox(ctx: Ctx) {
  const { env, t } = ctx;
  const { doc } = env;
  const input = h(doc, 'input', {
    type: 'search',
    class: 'pnx-palette-input',
    placeholder: t('pal.placeholder'),
    'aria-label': t('pal.title'),
    role: 'combobox',
    'aria-expanded': 'true',
    'aria-controls': 'pnx-palette-list',
    autocomplete: 'off',
    spellcheck: 'false',
  });
  const list = h(doc, 'ul', { class: 'pnx-palette-list', id: 'pnx-palette-list', role: 'listbox' });
  const empty = h(doc, 'p', { class: 'pnx-palette-empty', hidden: true }, t('pal.none'));
  const box = h(
    doc,
    'div',
    {
      class: 'pnx-palette-box',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-label': t('pal.title'),
    },
    h(doc, 'div', { class: 'pnx-palette-field' }, sicon(env, 'search'), input),
    list,
    empty,
    h(doc, 'p', { class: 'pnx-palette-foot' }, t('pal.foot')),
  );
  const el = h(doc, 'div', { class: 'pnx-palette', hidden: true }, box);
  doc.body.append(el);
  return { el, input, list, empty };
}

/**
 * The command palette (Ctrl or Cmd+K): a search field over every action and setting, with the key
 * of each and the recent ones first. Arrow keys move, Enter runs, Escape closes and gives the focus
 * back. A query closed without running stays for the next opening.
 */
export function createPalette(ctx: Ctx, commands: () => readonly Command[]): Palette {
  const { env, settings } = ctx;
  const { doc } = env;
  const { el, input, list, empty } = paletteBox(ctx);
  let shown: Command[] = [];
  let at = 0;
  let before: HTMLElement | null = null;

  const paint = (): void => {
    list.querySelectorAll('[role="option"]').forEach((li, i) => {
      li.setAttribute('aria-selected', String(i === at));
      if (i === at) {
        input.setAttribute('aria-activedescendant', li.id);
        (li as HTMLElement).scrollIntoView?.({ block: 'nearest' });
      }
    });
  };
  const fill = (): void => {
    const recent = readRecent(ctx);
    shown = rankCommands(commands(), input.value, recent).slice(0, SHOWN);
    at = 0;
    list.replaceChildren(
      ...shown.map((c, i) => {
        const li = paletteItem(ctx, c, i, recent.includes(c.id) && input.value === '');
        li.addEventListener('click', () => run(i));
        return li;
      }),
    );
    empty.hidden = shown.length > 0;
    paint();
  };
  const close = (): void => {
    if (el.hidden) return;
    el.hidden = true;
    before?.focus?.();
  };
  const run = (i: number): void => {
    const c = shown[i];
    if (c === undefined) return;
    settings.write('paletteRecent', JSON.stringify(remember(readRecent(ctx), c.id)), true);
    // A query that ran is done; one left without running stays for the next opening.
    input.value = '';
    close();
    c.run();
  };
  input.addEventListener('input', fill);
  input.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      at = (at + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % Math.max(1, shown.length);
      paint();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      run(at);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  });
  el.addEventListener('pointerdown', (e) => e.target === el && close());
  return {
    open: (query) => {
      if (el.hidden) before = doc.activeElement as HTMLElement | null;
      if (query !== undefined) input.value = query;
      el.hidden = false;
      fill();
      input.focus();
      if (query === undefined) input.select();
    },
    close,
    isOpen: () => !el.hidden,
  };
}
