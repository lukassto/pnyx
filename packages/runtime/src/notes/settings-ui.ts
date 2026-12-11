// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import type { FieldGroup } from '../logic/fields';
import type { Ctx } from './ctx';
import { filesSection, settingsFooter, syncSection } from './settings-footer';
import { fieldRows } from './settings-look';
import type { LayoutControl } from './layout-control';
import { layoutGroup } from './settings-layout';
import { presenterGroup } from './settings-presenter';
import { createRows } from './settings-rows';
import { bindDrop, profileBar } from './settings-transfer';
import { drawerHead } from './settings-head';
import { filterSettings } from './settings-search';

const GROUPS = ['marks', 'pointer', 'laser', 'pen', 'layout', 'presenter', 'deck'] as const;

export interface SettingsUi {
  readonly panel: HTMLElement;
  refresh(): void;
}

/**
 * The settings drawer. Everything applies at once, a search field filters the rows as you type,
 * every row has a reset arrow and a mark that show only when the value differs from the default,
 * every section has its own reset with undo, and the less common options sit in a closed More.
 */
export function createSettingsUi(
  ctx: Ctx,
  on: {
    keys(): void;
    reconnect(): void;
    transports(): string;
    status(): string;
    layout: LayoutControl;
    close(): void;
    restoreAll(): void;
  },
): SettingsUi {
  const { doc } = ctx.env;
  const { t } = ctx;
  const rows = createRows(ctx);
  const { row, onOff, group } = rows;
  const profiles = profileBar(ctx, rows);
  const sync = syncSection(ctx, rows, on.reconnect);
  const f = Object.fromEntries(GROUPS.map((g) => [g, fieldRows(ctx, rows, g)] as const)) as Record<
    FieldGroup,
    ReturnType<typeof fieldRows>
  >;
  const { marks, pointer, laser, pen, presenter, deck } = f;
  const sections = [
    group(
      t('set.marks'),
      [row(t('set.mirrorMarks'), onOff('mirrorMarks'), 'mirrorMarks'), ...marks.main],
      [row(t('set.mirrorLive'), onOff('mirrorLive'), 'mirrorLive'), ...marks.more],
    ),
    group(
      t('set.pointer'),
      [row(t('set.mirrorPointer'), onOff('mirrorPointer'), 'mirrorPointer'), ...pointer.main],
      pointer.more,
    ),
    group(t('set.laser'), laser.main, laser.more),
    group(t('set.drawing'), pen.main, [
      ...pen.more,
      row(t('set.mirrorDraw'), onOff('mirrorDraw'), 'mirrorDraw'),
    ]),
    presenterGroup(ctx, rows, presenter),
    layoutGroup(ctx, rows, f.layout, on.layout, on.restoreAll),
    group(t('set.deck'), deck.main, deck.more),
    // The link and the files get a tab of their own, so every part of the settings is one tab away.
    rows.section(t('set.syncFiles'), sync.el, filesSection(ctx)),
  ];
  const head = drawerHead(ctx, sections, on.close);
  const body = h(doc, 'div', { class: 'pnx-sbody' }, profiles.el, ...sections, head.empty);
  head.search.addEventListener('input', () => filterSettings(body, head.empty, head.search.value));
  const panel = h(
    doc,
    'div',
    { class: 'pnx-settings' },
    head.el,
    h(doc, 'div', { class: 'pnx-smain' }, head.nav, body),
    settingsFooter(ctx, on.keys),
  );
  head.bind(panel);
  bindDrop(ctx, panel);
  return {
    panel,
    refresh: () => {
      profiles.sync();
      sync.refresh(`${on.status()}. ${on.transports()}`);
    },
  };
}
