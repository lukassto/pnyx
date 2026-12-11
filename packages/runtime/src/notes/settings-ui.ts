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

const GROUPS = ['marks', 'pointer', 'laser', 'pen', 'layout', 'presenter', 'deck'] as const;

export interface SettingsUi {
  readonly panel: HTMLElement;
  refresh(): void;
}

/**
 * The settings panel. Everything applies at once, every row has a reset arrow that shows only when
 * the value differs from the default, and the less common drawing options sit in a closed section
 * to keep the panel short.
 */
export function createSettingsUi(
  ctx: Ctx,
  on: {
    keys(): void;
    reconnect(): void;
    transports(): string;
    status(): string;
    layout: LayoutControl;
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
  const panel = h(
    doc,
    'div',
    { class: 'pnx-settings' },
    h(doc, 'h2', {}, t('set.title')),
    profiles.el,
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
    layoutGroup(ctx, rows, f.layout, on.layout),
    group(t('set.deck'), deck.main, deck.more),
    sync.el,
    filesSection(ctx),
    settingsFooter(ctx, on.keys),
  );
  bindDrop(ctx, panel);
  return {
    panel,
    refresh: () => {
      profiles.sync();
      sync.refresh(`${on.status()}. ${on.transports()}`);
    },
  };
}
