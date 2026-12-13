// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { readLayouts } from '../../logic/my-layouts';
import { presetTree } from '../logic/presets';
import type { Ui } from '../ui';
import { type Entry, dirtyOf, entriesOf, keyOf } from './logic';

/** The layout the page names, or null when it was deleted or belongs to another project. */
function baseOf(ui: Ui): Entry | null {
  const key = keyOf(ui.prefs.get('layoutId'));
  const e = entriesOf(readLayouts(ui.settings.get('myLayouts')), ui.data.deckId).find(
    (x) => x.key === key,
  );
  return e && e.scope !== 'other' ? e : null;
}

/** The name of the layout in use: a built-in one by its id, a saved one by its name, else Unsaved layout. */
export function layoutName(ui: Ui): string {
  const b = baseOf(ui);
  if (!b) return ui.t('ui.lw.unsaved');
  return b.name ?? ui.t(`ui.preset.${b.id}.name`);
}

/** Whether the page differs from the layout it names, for the dot on the layout chip. */
export function layoutDirty(ui: Ui): boolean {
  const { prefs } = ui;
  const tree = prefs.get('tree') ?? presetTree(prefs.get('layoutId'));
  return dirtyOf(baseOf(ui), tree, prefs.get('dock'));
}
