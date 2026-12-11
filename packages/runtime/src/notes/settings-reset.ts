// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { SETTINGS, type SettingId, type Settings } from '../logic/settings';

/** Stored texts by id. `null` stands for a setting that had no stored value. */
export type Saved = Partial<Record<SettingId, string | null>>;

/** Reset and undo of settings. Only the speaker page offers them, so the deck page carries none of it. */
export function resetOps(s: Settings): {
  isDefault(id: SettingId): boolean;
  reset(id: SettingId): string | null;
  resetAll(): Saved;
  restore(saved: Saved): void;
} {
  const ids = Object.keys(SETTINGS) as SettingId[];
  return {
    isDefault: (id) => s.raw(id) === null,
    reset: (id) => {
      const before = s.raw(id);
      s.write(id, null);
      return before;
    },
    resetAll: () => {
      const before: Saved = {};
      for (const id of ids) {
        const raw = s.raw(id);
        if (raw !== null) before[id] = raw;
        s.write(id, null, true);
      }
      s.refresh(null);
      return before;
    },
    restore: (saved) => {
      for (const [id, raw] of Object.entries(saved)) s.write(id as SettingId, raw ?? null, true);
      s.refresh(null);
    },
  };
}
