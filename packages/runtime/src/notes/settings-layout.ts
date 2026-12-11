// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import { LAYOUT_IDS, PRESET_NAMES } from '../logic/layout';
import type { SettingId } from '../logic/settings';
import type { Ctx } from './ctx';
import type { LayoutControl } from './layout-control';
import { type Control, segmented } from './settings-controls';
import type { Rows } from './settings-rows';

/** The preset buttons. While the values match no preset none is pressed and "Custom" is named. */
function presetControl(ctx: Ctx, control: LayoutControl): Control {
  const { env, t, settings } = ctx;
  const seg = segmented(
    env,
    PRESET_NAMES.map((name) => ({ value: name, label: t(`set.layout.${name}`) })),
    () => settings.get('layout') as (typeof PRESET_NAMES)[number],
    control.preset,
  );
  const custom = h(env.doc, 'span', { class: 'pnx-shint' }, t('set.layout.custom'));
  return {
    el: h(env.doc, 'div', { class: 'pnx-layout-presets' }, seg.el, custom),
    sync: () => {
      seg.sync();
      custom.hidden = settings.get('layout') !== 'custom';
    },
  };
}

/** The "Layout" section: presets, then the rows of the layout table, then a button that resets them all. */
export function layoutGroup(
  ctx: Ctx,
  rows: Rows,
  fields: { main: HTMLElement[]; more: HTMLElement[] },
  control: LayoutControl,
  restoreAll: () => void,
): HTMLElement {
  const { env, t } = ctx;
  const reset = h(
    env.doc,
    'button',
    { type: 'button', class: 'pnx-btn pnx-small pnx-layout-reset' },
    t('set.layoutReset'),
  );
  reset.addEventListener('click', control.reset);
  const all = h(
    env.doc,
    'button',
    { type: 'button', class: 'pnx-btn pnx-small pnx-restore-all' },
    t('menu.restoreAll'),
  );
  all.addEventListener('click', restoreAll);
  return rows.group(
    t('set.layoutTitle'),
    [
      rows.row(
        t('set.layout'),
        presetControl(ctx, control),
        ...(LAYOUT_IDS as readonly SettingId[]),
      ),
      ...fields.main,
      h(env.doc, 'div', { class: 'pnx-srow pnx-sactions' }, all),
    ],
    [...fields.more, reset],
  );
}
