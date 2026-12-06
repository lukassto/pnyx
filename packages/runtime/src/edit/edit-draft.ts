// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type { KeyValueStore } from '../types';

/** Unsaved notes text per slide. */
export interface DraftStore {
  get(slideId: string): string | null;
  /** Keeps the text, or forgets the draft when `text` is null. */
  set(slideId: string, text: string | null): void;
}

/** The unsaved notes of each slide, kept in browser storage until the server confirms them. */
export function createDraftStore(storage: KeyValueStore | null, deckId: string): DraftStore {
  const keyOf = (slideId: string): string =>
    `${DEFAULTS.storagePrefix}:${deckId}:${DEFAULTS.storeKeys.draft}:${slideId}`;
  return {
    get: (slideId) => {
      try {
        return storage?.getItem(keyOf(slideId)) ?? null;
      } catch {
        return null;
      }
    },
    set: (slideId, text) => {
      try {
        if (text === null) storage?.removeItem?.(keyOf(slideId));
        else storage?.setItem(keyOf(slideId), text);
      } catch {
        // The server copy is the safe one, the draft is a second chance.
      }
    },
  };
}
