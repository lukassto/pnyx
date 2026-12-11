// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { goView } from '../dom/views';
import { type ViewMode, parseView, pickMode } from '../logic/view';
import type { Ctx } from './ctx';
import type { MarkExport } from './mark-export';
import { createMenuActions } from './menus';
import type { LayoutControl } from './layout-control';
import type { PopoverHost } from './popover';
import { createSettingsUi } from './settings-ui';
import type { Tabs } from './tabs';
import { type MenuActions, type Topbar, createTopbar } from './topbar';
import type { PanelState } from './topbar-menu';
import type { Toolbar } from './toolbar';
import type { DevApi } from './host';

export interface Shell {
  readonly topbar: Topbar;
  readonly menu: MenuActions;
  readonly settingsUi: ReturnType<typeof createSettingsUi>;
  view(): ViewMode;
  switchView(mode: ViewMode): void;
  /** Initial tab from `?view=`. */
  tab(): ReturnType<typeof parseView>['tab'];
}

const STATUS_KEY = { synced: 'Synced', waiting: 'Waiting', offline: 'Offline' } as const;

/** The link described in words: the transports in use and the connection status. */
function describeLink(ctx: Ctx): { describe(): string; status(): string } {
  const { t, session } = ctx;
  return {
    describe: () => {
      const names = session.transports();
      return names.length === 0
        ? t('sync.none')
        : `${t('set.transport')}: ${names.map((n) => t(`sync.${n}`)).join(', ')}`;
    },
    status: () => t(`notes.status${STATUS_KEY[session.status()]}`),
  };
}

/** Top bar, settings panel and view switching. The view comes from the address, else the last choice. */
export function createShell(
  ctx: Ctx,
  pops: PopoverHost,
  tabs: Tabs,
  help: { toggle(force?: boolean): boolean },
  exporter: MarkExport,
  dev: () => DevApi | null,
  onPlaced: () => void,
  layout: LayoutControl,
  bar: Toolbar,
  palette: (query?: string) => void,
  panels: PanelState,
): Shell {
  const { env, t, session, settings, data, toast } = ctx;
  const { win } = env;
  const parsed = parseView(win.location.search, 'notes');
  let view: ViewMode = pickMode(
    'notes',
    win.location.search,
    settings.get('startView'),
    settings.get('view'),
  );
  const { describe, status } = describeLink(ctx);
  const settingsUi = createSettingsUi(ctx, {
    keys: () => {
      topbar.settings.close();
      help.toggle(true);
    },
    reconnect: () => session.reconnect(),
    transports: describe,
    status,
    layout,
    close: () => topbar.settings.close(true),
    restoreAll: () => panels.restoreAll(),
  });
  const sendMarks = (): void =>
    void dev()
      ?.postMarks(exporter.file())
      .then((ok) => toast.show(t(ok ? 'marks.sent' : 'marks.sendFailed')));
  const menu = createMenuActions(ctx, exporter, sendMarks, layout);
  const topbar = createTopbar(ctx, pops, {
    onView: (m) => shell.switchView(m),
    onHelp: () => help.toggle(),
    settingsUi,
    menu,
    reconnect: () => session.reconnect(),
    describe,
    onPlaced,
    layout,
    bar,
    palette,
    panels,
  });
  const shell: Shell = {
    topbar,
    menu,
    settingsUi,
    view: () => view,
    tab: () => parsed.tab,
    switchView: (m) =>
      goView(env, session, data.deckId, 'notes', m, {
        tab: tabs.current(),
        onSame: () => {
          view = m;
          topbar.setView(m);
          if (m !== 'deck') settings.set('view', m);
          toast.show(t('toast.view', { view: t(`view.${m}`) }));
        },
      }),
  };
  return shell;
}
