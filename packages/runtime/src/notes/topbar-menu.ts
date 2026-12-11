// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import { PRESET_NAMES } from '../logic/layout';
import type { Ctx } from './ctx';
import { barButton, menuItem } from './bar-button';
import type { LayoutControl } from './layout-control';
import type { Popover, PopoverHost } from './popover';

export interface MenuActions {
  readonly secondScreen: () => void;
  readonly copyLink: () => void;
  readonly fullscreen: () => void;
  readonly exportMarks: () => void;
  readonly print: () => void;
  readonly resetTimer: () => void;
  readonly layoutNext: () => void;
  readonly layoutSwap: () => void;
  readonly layoutReset: () => void;
  /** Only offered in dev: write the marks file. */
  readonly sendMarks: () => void;
}

export interface MoreMenu {
  readonly popover: Popover;
  /** Show the dev-only menu items. */
  setDev(on: boolean): void;
}

const sep = (ctx: Ctx): HTMLElement =>
  h(ctx.env.doc, 'div', { class: 'pnx-menu-sep', role: 'separator' });

/**
 * The present menu of the bar: the views (the switcher goes in `views`), the second screen and
 * the things one does with a talk: links, fullscreen, the handout, marks and the timer.
 */
export function createPresentMenu(
  ctx: Ctx,
  pops: PopoverHost,
  actions: MenuActions,
  views: HTMLElement,
): MoreMenu {
  const { t } = ctx;
  const close = (): void => popover.close(true);
  const item = (label: string, run: () => void, keys?: string): HTMLButtonElement =>
    menuItem(ctx, label, run, close, keys);
  const sendItem = item(t('marks.send'), actions.sendMarks);
  sendItem.hidden = true;
  const popover = pops.make({
    trigger: barButton(ctx, { icon: 'present', label: t('bar.menu'), cls: 'pnx-present-btn' }),
    panel: h(
      ctx.env.doc,
      'div',
      { class: 'pnx-menu' },
      h(ctx.env.doc, 'div', { class: 'pnx-menu-head' }, t('view.label')),
      views,
      sep(ctx),
      item(t('menu.second'), actions.secondScreen),
      item(t('deck.fullscreen'), actions.fullscreen, 'F'),
      item(t('menu.copyLink'), actions.copyLink),
      item(t('menu.print'), actions.print),
      sep(ctx),
      item(t('menu.exportMarks'), actions.exportMarks),
      sendItem,
      item(t('menu.resetTimer'), actions.resetTimer, 'R'),
    ),
    role: 'menu',
    label: t('bar.menu'),
  });
  return { popover, setDev: (on) => void (sendItem.hidden = !on) };
}

/** The layout menu: the arrangements with the current one ticked, swap, my layout, reset, move a panel. */
export function createLayoutMenu(
  ctx: Ctx,
  pops: PopoverHost,
  layout: LayoutControl,
  movePanel: () => void,
): Popover {
  const { t, settings, env } = ctx;
  const close = (): void => popover.close(true);
  const item = (label: string, run: () => void, keys?: string): HTMLButtonElement =>
    menuItem(ctx, label, run, close, keys);
  const presets = PRESET_NAMES.map((name) => {
    const b = item(t(`set.layout.${name}`), () => layout.preset(name));
    b.setAttribute('role', 'menuitemradio');
    b.setAttribute('data-layout', name);
    return b;
  });
  const sync = (): void =>
    presets.forEach((b) =>
      b.setAttribute(
        'aria-checked',
        String(b.getAttribute('data-layout') === settings.get('layout')),
      ),
    );
  const popover = pops.make({
    trigger: barButton(ctx, { icon: 'layout', label: t('bar.layout'), keys: 'A' }),
    panel: h(
      env.doc,
      'div',
      { class: 'pnx-menu' },
      h(env.doc, 'div', { class: 'pnx-menu-head' }, t('set.layout')),
      ...presets,
      sep(ctx),
      item(t('menu.layoutSwap'), layout.swap, '⇧A'),
      item(t('menu.movePanel'), movePanel),
      item(t('menu.saveMine'), layout.saveMine),
      item(t('menu.useMine'), layout.useMine),
      item(t('menu.layoutReset'), layout.reset),
    ),
    role: 'menu',
    label: t('bar.layout'),
    onOpen: sync,
  });
  // Radio items count as menu items for the arrow keys of the popover.
  presets.forEach((b) => b.classList.add('pnx-menuitem'));
  return popover;
}
