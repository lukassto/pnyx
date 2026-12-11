// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { NOTES } from '../config/notes';
import { DEFAULTS } from '../config/defaults';
import { fromStored, toStored } from '../logic/marks-export';
import { visibleMarks } from '../logic/state';
import type { Ctx } from './ctx';
import type { DevApi } from './host';
import type { MarkExport } from './mark-export';

export interface MarkStore {
  /** Put the marks of the last visit back. Safe to call while another page already holds them. */
  restore(): void;
  /** Note that something may have changed. Writes after a short quiet time. */
  touch(): void;
  setDev(dev: DevApi | null): void;
}

/**
 * Marks live in the sync state, which a reload loses when no other page is open. This keeps a copy
 * in localStorage keyed by slide id, and under `pnyx dev` also writes `<deck>.pnyx-marks.json`.
 */
export function createMarkStore(ctx: Ctx, exporter: MarkExport): MarkStore {
  const { env, data, session } = ctx;
  const key = `${DEFAULTS.storagePrefix}:${data.deckId}:${DEFAULTS.storeKeys.marks}`;
  const slides = data.slides.map((s) => ({ id: s.id, title: s.title }));
  let last = '';
  let sent = '';
  let dev: DevApi | null = null;
  let cancel: (() => void) | null = null;
  const flush = (): void => {
    const json = JSON.stringify(toStored(visibleMarks(session.state()), slides));
    if (json !== last) {
      last = json;
      try {
        env.storage?.setItem(key, json);
      } catch {
        // Marks stay in the sync state while the page is open.
      }
    }
    const marks = exporter.file();
    const file = JSON.stringify(marks);
    // A page that opens without marks has nothing to write; the first mark or a removal writes.
    const nothing = sent === '' && marks.marks.length === 0;
    if (dev?.hasMarks === true && file !== sent && !nothing) {
      sent = file;
      void dev.postMarks(marks);
    }
  };
  return {
    restore: () => {
      let raw: string | null;
      try {
        raw = env.storage?.getItem(key) ?? null;
      } catch {
        raw = null;
      }
      last = raw ?? '';
      session.restoreMarks(fromStored(raw, slides));
    },
    touch: () => {
      cancel?.();
      cancel = env.clock.after(NOTES.marks.storeDelayMs, flush);
    },
    setDev: (d) => void (dev = d),
  };
}
