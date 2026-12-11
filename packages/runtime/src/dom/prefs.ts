// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { type Settings, createSettings } from '../logic/settings';
import type { Env } from './env';

/** The settings store of this page. Changes made in another window arrive through `storage`. */
export function createPrefs(
  env: Env,
  deckId: string,
  layers: { deck?: Record<string, string>; once?: Record<string, string> } = {},
): { settings: Settings; stop: () => void } {
  const settings = createSettings(env.storage, deckId, layers.deck, layers.once);
  const onStorage = (e: StorageEvent): void => settings.refresh(e.key);
  env.win.addEventListener('storage', onStorage);
  return { settings, stop: () => env.win.removeEventListener('storage', onStorage) };
}

/** Hints the user has dismissed, kept as a comma list under one key. */
export function hintStore(env: Env): {
  seen(id: string): boolean;
  mark(id: string): void;
  clear(): void;
} {
  const key = `${DEFAULTS.storagePrefix}:${DEFAULTS.storeKeys.hints}`;
  const read = (): string[] => {
    try {
      return (env.storage?.getItem(key) ?? '').split(',').filter(Boolean);
    } catch {
      return [];
    }
  };
  const write = (list: string[]): void => {
    try {
      if (list.length === 0) env.storage?.removeItem?.(key);
      else env.storage?.setItem(key, list.join(','));
    } catch {
      // Hints show again next time, which is harmless.
    }
  };
  return {
    seen: (id) => read().includes(id),
    mark: (id) => write([...new Set([...read(), id])]),
    clear: () => write([]),
  };
}
