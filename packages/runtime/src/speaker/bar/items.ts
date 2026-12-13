// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { IconName } from '../kit/icon-data';
import { el, ibtn, icon } from '../kit/dom';
import type { Ui } from '../ui';
import { buildBudget } from './budget';
import type { Status } from './status';
import { buildTimer } from './timer';

/** What the bar items read from other modules. */
export interface BarPorts {
  readonly status: Status;
  readonly layoutName: () => string;
  readonly layoutDirty: () => boolean;
  /** The next-slides mode to restore when the eye turns the next slides back on. */
  readonly lastNext: () => 'single' | 'strip';
}

/** One item of the bar: its name and icon for the settings, and how to build it. */
export interface BarItem {
  readonly name: string;
  readonly icon: IconName;
  readonly build: () => HTMLElement;
}

/** The bar items, built for a page. */
// eslint-disable-next-line max-lines-per-function -- one closure shares the ports across the item builders
export function barItems(ui: Ui, p: BarPorts): Readonly<Record<string, BarItem>> {
  const { doc, t, talk, prefs } = ui;
  const iconBtn = (
    name: IconName,
    tip: string,
    kbd: string,
    run: () => void,
    cls = 'hide-narrow',
  ) => ibtn(doc, name, tip, run, { 'data-kbd': kbd, class: cls });
  const nextBtn = (): HTMLElement => {
    const on = prefs.get('nextMode') !== 'off';
    const b = iconBtn('eye', t('ui.bar.nextTip'), '', () => {
      const off = prefs.get('nextMode') === 'off';
      ui.set(
        'nextMode',
        off ? p.lastNext() : 'off',
        t(off ? 'ui.bar.nextShown' : 'ui.bar.nextHidden'),
      );
    });
    b.removeAttribute('data-kbd');
    b.setAttribute('aria-pressed', String(on));
    b.dataset.nextbtn = '1';
    return b;
  };
  return {
    title: {
      name: t('ui.bar.item.title'),
      icon: 'file',
      build: () =>
        el(
          doc,
          'div',
          { class: 'pnx-ui-deck-title hide-narrow' },
          ui.data.title,
          el(doc, 'small', {}, t('ui.bar.presenter')),
        ),
    },
    status: { name: t('ui.bar.item.status'), icon: 'sync', build: () => p.status.build() },
    timer: { name: t('ui.bar.item.timer'), icon: 'timer', build: () => buildTimer(ui) },
    pace: {
      name: t('ui.bar.item.pace'),
      icon: 'clock',
      build: () =>
        el(doc, 'span', { class: 'pnx-ui-pace hide-narrow', 'data-tip': t('ui.pace.tip') }),
    },
    budget: { name: t('ui.bar.item.budget'), icon: 'timer', build: () => buildBudget(ui) },
    next: { name: t('ui.bar.item.next'), icon: 'eye', build: nextBtn },
    counter: {
      name: t('ui.bar.item.counter'),
      icon: 'slides',
      build: () =>
        el(
          doc,
          'div',
          { class: 'pnx-ui-zone pnx-ui-counter-wrap' },
          iconBtn('left', t('ui.bar.prev'), 'Left', () => talk.go(talk.idx() - 1)),
          el(doc, 'span', { class: 'pnx-ui-counter' }),
          iconBtn('right', t('ui.bar.next'), 'Right', () => talk.go(talk.idx() + 1)),
        ),
    },
    layout: {
      name: t('ui.bar.item.layout'),
      icon: 'layout',
      build: () =>
        el(
          doc,
          'button',
          {
            type: 'button',
            class: 'pnx-ui-laychip',
            'data-kbd': 'Shift+L',
            onclick: (e: MouseEvent) => ui.act.layoutSwitcher(e.currentTarget as Element),
          },
          el(doc, 'span', { class: 'li' }, icon(doc, 'layout')),
          el(doc, 'span', { class: 'ln' }),
          el(doc, 'i', { class: 'ldot' }),
        ),
    },
    palette: {
      name: t('ui.bar.item.palette'),
      icon: 'search',
      build: () => iconBtn('search', t('ui.bar.commands'), 'Ctrl+K', () => ui.act.openPalette()),
    },
    settings: {
      name: t('ui.bar.item.settings'),
      icon: 'gear',
      build: () => iconBtn('gear', t('ui.bar.settings'), ',', () => ui.act.openSettings(), ''),
    },
  };
}

/** The layout icon next to the eye: opens the layout switcher. */
export function layoutIcon(ui: Ui): HTMLElement {
  return ibtn(
    ui.doc,
    'layout',
    ui.t('ui.bar.layout'),
    (e) => ui.act.layoutSwitcher(e.currentTarget as Element),
    {
      class: 'layicon',
      'data-kbd': 'Shift+L',
    },
  );
}

/** Repaint the layout chip: name, changed dot and tooltip. */
export function paintLayChip(ui: Ui, chip: HTMLElement, name: string, dirty: boolean): void {
  const ln = chip.querySelector('.ln');
  if (ln) ln.textContent = name;
  chip.toggleAttribute('data-dirty', dirty);
  chip.dataset.tip = ui.t(dirty ? 'ui.lay.chipTipDirty' : 'ui.lay.chipTip', { name });
  chip.dataset.sub = ui.t(dirty ? 'ui.lay.chipSubDirty' : 'ui.lay.chipSub');
}
