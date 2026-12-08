// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import { icon } from '../dom/icons';
import type { LinkStatus } from '../logic/link';
import type { ViewMode } from '../logic/view';
import type { Ctx } from './ctx';
import type { Popover, PopoverHost } from './popover';
import type { SettingsUi } from './settings-ui';
import { createBlankChip } from './topbar-blank-chip';
import { createDemoChip } from './topbar-demo-chip';
import { createMoreMenu, type MenuActions } from './topbar-menu';
import { createSyncChip } from './topbar-sync';
import { createViewSwitcher } from './topbar-view-switcher';

export type { MenuActions };

export interface Topbar {
  setView(mode: ViewMode): void;
  setStatus(status: LinkStatus): void;
  readonly settings: Popover;
  readonly menu: Popover;
  readonly sync: Popover;
  readonly helpButton: HTMLButtonElement;
  /** Show the dev-only menu items. */
  setDev(on: boolean): void;
  /** Show or hide the "Audience: black" chip. */
  setBlank(mode: 'none' | 'black' | 'white'): void;
}

/** An icon-only bar button. */
function iconButton(ctx: Ctx, glyph: 'help' | 'gear', label: string): HTMLButtonElement {
  return h(
    ctx.env.doc,
    'button',
    { type: 'button', class: 'pnx-btn pnx-ib', title: label, 'aria-label': label },
    icon(ctx.env, glyph),
  );
}

/** View switcher, sync chip with its popover, the more menu, help and the settings gear. */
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
  },
): Topbar {
  const { t, layout } = ctx;
  const switcher = createViewSwitcher(ctx, d.onView);
  const sync = createSyncChip(ctx, pops, d);
  const setBlank = createBlankChip(ctx);
  createDemoChip(ctx);
  const more = createMoreMenu(ctx, pops, d.menu);
  const help = iconButton(ctx, 'help', t('bar.help'));
  help.addEventListener('click', d.onHelp);
  const settings = pops.make({
    trigger: iconButton(ctx, 'gear', t('bar.settings')),
    panel: d.settingsUi.panel,
    role: 'dialog',
    label: t('set.title'),
    onOpen: d.settingsUi.refresh,
  });
  layout.slots.actions.append(more.popover.root, help, settings.root);
  return {
    settings,
    menu: more.popover,
    sync: sync.popover,
    helpButton: help,
    setDev: more.setDev,
    setBlank,
    setView: (mode) => {
      switcher.select(mode);
      layout.place(mode === 'split' ? 'split' : 'presenter');
      d.onPlaced();
    },
    setStatus: sync.setStatus,
  };
}
