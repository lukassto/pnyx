// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import { icon } from '../dom/icons';
import type { Ctx } from './ctx';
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

/** The "more" menu of the speaker bar. */
export function createMoreMenu(ctx: Ctx, pops: PopoverHost, actions: MenuActions): MoreMenu {
  const { env, t } = ctx;
  const { doc } = env;
  const item = (label: string, run: () => void): HTMLButtonElement => {
    const b = h(doc, 'button', { type: 'button', class: 'pnx-menuitem', role: 'menuitem' }, label);
    b.addEventListener('click', () => {
      popover.close(true);
      run();
    });
    return b;
  };
  const sendItem = item(t('marks.send'), actions.sendMarks);
  sendItem.hidden = true;
  const more = h(
    doc,
    'button',
    { type: 'button', class: 'pnx-btn pnx-ib', title: t('bar.menu'), 'aria-label': t('bar.menu') },
    icon(env, 'dots'),
  );
  const popover = pops.make({
    trigger: more,
    panel: h(
      doc,
      'div',
      { class: 'pnx-menu' },
      item(t('menu.second'), actions.secondScreen),
      item(t('menu.copyLink'), actions.copyLink),
      item(t('deck.fullscreen'), actions.fullscreen),
      item(t('menu.exportMarks'), actions.exportMarks),
      sendItem,
      item(t('menu.layoutNext'), actions.layoutNext),
      item(t('menu.layoutSwap'), actions.layoutSwap),
      item(t('menu.layoutReset'), actions.layoutReset),
      item(t('menu.print'), actions.print),
      item(t('menu.resetTimer'), actions.resetTimer),
    ),
    role: 'menu',
    label: t('bar.menu'),
  });
  return { popover, setDev: (on) => void (sendItem.hidden = !on) };
}
