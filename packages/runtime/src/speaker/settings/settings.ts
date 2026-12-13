// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Ui } from '../ui';
import { createSettingsModal } from './modal';
import type { SettingsDeps } from './types';

export type { SettingsDeps } from './types';
export { settingsIndex } from './search';

/**
 * Build the settings dialog and assign `ui.act.openSettings(tab?)`. The dialog follows every
 * stored change of the preferences and the product settings while it is open.
 */
export function installSettings(ui: Ui, deps: SettingsDeps): void {
  const modal = createSettingsModal(ui, deps);
  ui.prefs.subscribe((id) => modal.onChange({ store: 'pref', id }));
  ui.settings.subscribe((id) => modal.onChange({ store: 'set', id }));
  ui.act.openSettings = modal.open;
}
