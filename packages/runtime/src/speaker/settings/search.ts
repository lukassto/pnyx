// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Ui } from '../ui';
import { bind, isModified } from './bind';
import { ROWS, type Row, descKey, labelKey, tabKey } from './rows';

/** The search word that lists every changed setting. */
const MODIFIED = '@modified';

/** Whether a row matches a search: every word in its label, description, tab or sub tab, or changed for `@modified`. */
export function matchesRow(ui: Ui, row: Row, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (q === MODIFIED) return isModified(row, bind(ui, row.src));
  const dk = descKey(row);
  const text = [
    ui.t(labelKey(row)),
    dk ? ui.t(dk) : '',
    ui.t(tabKey(row.tab)),
    row.sub ? ui.t(`ui.settings.sub.${row.sub}`) : '',
  ]
    .join(' ')
    .toLowerCase();
  return q.split(/\s+/).every((w) => text.includes(w));
}

/** One searchable setting for the command palette. */
export interface SettingsEntry {
  /** Tab id, for `ui.act.openSettings(tab)`. */
  readonly tab: string;
  readonly sub?: string;
  readonly id: string;
  readonly tabLabel: string;
  readonly label: string;
  readonly tabLabelKey: string;
  readonly labelKey: string;
}

/** Every setting row with its tab, translated and as message keys, for the command palette. */
export function settingsIndex(ui: Ui): SettingsEntry[] {
  return ROWS.map((r) => ({
    tab: r.tab,
    ...(r.sub ? { sub: r.sub } : {}),
    id: r.id,
    tabLabel: ui.t(tabKey(r.tab)),
    label: r.sub ? `${ui.t(`ui.settings.sub.${r.sub}`)}: ${ui.t(labelKey(r))}` : ui.t(labelKey(r)),
    tabLabelKey: tabKey(r.tab),
    labelKey: labelKey(r),
  }));
}
