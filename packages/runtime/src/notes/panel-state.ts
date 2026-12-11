// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { PanelId } from '../logic/layout-tree';
import type { SettingId } from '../logic/settings';
import type { Ctx } from './ctx';
import type { Dock } from './layout-dock';
import type { LayoutControl } from './layout-control';
import type { PanelState } from './topbar-menu';

/** Each panel with the setting that switches it on or off. */
const SWITCHES: readonly [PanelId, SettingId][] = [
  ['current', 'showCurrent'],
  ['next', 'nextPreview'],
  ['notes', 'showNotes'],
  ['slides', 'showSlides'],
  ['timer', 'showTimer'],
];

/**
 * The panels that are out of sight, switched off or minimised, and how to bring each back. Restore
 * all panels switches every one on and gives every minimised one back, with undo.
 */
export function createPanelState(ctx: Ctx, layout: LayoutControl, dock: Dock): PanelState {
  const { settings, toast, t } = ctx;
  const show = (id: SettingId): void => {
    if (id === 'showCurrent' || id === 'nextPreview' || id === 'showNotes') layout.togglePanel(id);
    else {
      const before = layout.snapshot();
      settings.write(id, null);
      toast.show(t('toast.panelOn', { panel: t(`set.${id}`) }), {
        label: t('notes.undo'),
        run: () => layout.restoreSaved(before),
      });
    }
  };
  return {
    off: () =>
      SWITCHES.filter(([, id]) => settings.get(id) === 'off').map(([panel, id]) => ({
        panel,
        show: () => show(id),
      })),
    minimized: dock.minimized,
    restore: dock.restorePanels,
    minimize: dock.minimize,
    restoreAll: () => {
      const before = layout.snapshot();
      for (const [, id] of SWITCHES) settings.write(id, null, true);
      settings.write('minimized', null, true);
      settings.refresh(null);
      toast.show(t('toast.restoredAll'), {
        label: t('notes.undo'),
        run: () => layout.restoreSaved(before),
      });
    },
  };
}
