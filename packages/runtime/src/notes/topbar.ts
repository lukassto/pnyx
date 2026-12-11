// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import type { LinkStatus } from '../logic/link';
import type { ViewMode } from '../logic/view';
import type { Ctx } from './ctx';
import { barButton } from './bar-button';
import type { LayoutControl } from './layout-control';
import type { Popover, PopoverHost } from './popover';
import type { SettingsUi } from './settings-ui';
import { createBlankChip } from './topbar-blank-chip';
import { createDemoChip } from './topbar-demo-chip';
import { createLayoutMenu, createPresentMenu, type MenuActions } from './topbar-menu';
import { createModeSwitch } from './topbar-mode';
import { createSyncChip } from './topbar-sync';
import { createBarTools } from './topbar-tools';
import { createViewSwitcher } from './topbar-view-switcher';
import type { Toolbar } from './toolbar';
import { modKey } from './palette-keys';

export type { MenuActions };

export interface Topbar {
  setView(mode: ViewMode): void;
  setStatus(status: LinkStatus): void;
  readonly settings: Popover;
  readonly menu: Popover;
  readonly layoutMenu: Popover;
  readonly sync: Popover;
  readonly helpButton: HTMLButtonElement;
  /** Show the dev-only menu items. */
  setDev(on: boolean): void;
  /** Show or hide the "Audience: black" chip. */
  setBlank(mode: 'none' | 'black' | 'white'): void;
}

const group = (ctx: Ctx, cls: string, ...kids: HTMLElement[]): HTMLElement =>
  h(ctx.env.doc, 'div', { class: `pnx-bar-group ${cls}` }, ...kids);

/**
 * The bar in three anchored columns: the title and the mode switch on the left, the timer in the
 * middle, and on the right the marking tools, layout, present menu, commands, help and settings.
 * Each column holds its place whatever the others show, so nothing in the bar moves when a clock ticks.
 */
export function createTopbar(
  ctx: Ctx,
  pops: PopoverHost,
  d: {
    onView(mode: ViewMode): void;
    onHelp(): void;
    settingsUi: SettingsUi;
    menu: MenuActions;
    reconnect(): void;
    describe(): string;
    /** The page was rearranged for a view. */
    onPlaced(): void;
    layout: LayoutControl;
    bar: Toolbar;
    palette(query?: string): void;
  },
): Topbar {
  const { t, layout } = ctx;
  const switcher = createViewSwitcher(ctx, d.onView);
  createModeSwitch(ctx, d.layout);
  const sync = createSyncChip(ctx, pops, d);
  const setBlank = createBlankChip(ctx);
  createDemoChip(ctx);
  const present = createPresentMenu(ctx, pops, d.menu, switcher.el);
  const layoutMenu = createLayoutMenu(ctx, pops, d.layout, () => d.palette(t('pal.movePrefix')));
  const swap = barButton(ctx, {
    icon: 'swap',
    label: t('menu.layoutSwap'),
    keys: '⇧A',
    run: d.layout.swap,
  });
  const palette = barButton(ctx, {
    icon: 'search',
    label: t('bar.palette'),
    keys: `${modKey(ctx.env)}K`,
    run: () => d.palette(),
  });
  const help = barButton(ctx, { icon: 'help', label: t('bar.help'), keys: '?', run: d.onHelp });
  const settings = pops.make({
    trigger: barButton(ctx, { icon: 'gear', label: t('bar.settings') }),
    panel: d.settingsUi.panel,
    role: 'dialog',
    label: t('set.title'),
    onOpen: d.settingsUi.refresh,
  });
  settings.panel.classList.add('pnx-drawer');
  layout.slots.actions.append(
    createBarTools(ctx, d.bar),
    group(ctx, 'pnx-bar-layout', layoutMenu.root, swap),
    group(ctx, 'pnx-bar-app', present.popover.root, palette, help, settings.root),
  );
  return {
    settings,
    menu: present.popover,
    layoutMenu,
    sync: sync.popover,
    helpButton: help,
    setDev: present.setDev,
    setBlank,
    setView: (mode) => {
      switcher.select(mode);
      layout.place(mode === 'split' ? 'split' : 'presenter');
      d.onPlaced();
    },
    setStatus: sync.setStatus,
  };
}
