// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { PANELS, isMode, matchPreset } from '../logic/layout';
import { readTree } from '../logic/layout-model';
import type { SettingId } from '../logic/settings';
import type { Ctx } from './ctx';
import { WATCHED } from './layout-apply';

/**
 * Keeps the arrangement valid after any change, wherever it came from (a row, a key, an import or
 * another window): at least one panel stays on, and `layout` names the preset the values match.
 */
export function watchLayout(ctx: Ctx, apply: (id: SettingId | null) => void): void {
  const { t, toast, settings } = ctx;
  const get = (id: SettingId): string => settings.get(id) as string;
  const panelRaw = (): Record<string, string | null> =>
    Object.fromEntries(PANELS.map((p) => [p, settings.raw(p)]));
  let known = panelRaw();
  settings.subscribe((id) => {
    if (id !== null && !WATCHED.has(id)) return;
    if (!PANELS.some((p) => get(p) === 'on')) {
      for (const p of PANELS) settings.write(p, id === null ? null : (known[p] ?? null), true);
      apply(null);
      toast.show(t('toast.panelNeeded'));
    }
    known = panelRaw();
    // A docked tree is named by whoever made it, and a mode only ends when a split value is set by hand.
    if (readTree(get('dock')) !== null) return;
    if (isMode(get('layout')) && id !== 'splitX' && id !== 'splitY') return;
    const name = matchPreset((m) => get(m));
    if (get('layout') !== name) settings.write('layout', name, true);
  });
}
