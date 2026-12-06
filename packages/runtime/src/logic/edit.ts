// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { NOTES } from '../config/notes';
import type { Clock } from '../types';

type EditField = 'notes' | 'text' | 'new-slide';

/** One change of one field of one slide. */
export interface EditJob {
  readonly slideId: string;
  readonly field: EditField;
  readonly patch: Readonly<Record<string, string>>;
}

/** The server answer to a save: the new hash, or why it failed. */
export type EditResult =
  | { readonly ok: true; readonly baseHash: string }
  | { readonly ok: false; readonly kind: 'stale' | 'auth' | 'invalid' | 'network' };

/** Where the queue stands, shown next to the editor. */
export type EditStatus = 'idle' | 'dirty' | 'saving' | 'saved' | 'failed' | 'conflict';

/** Debounced, serial saving of edits. */
export interface EditQueue {
  /** Record the newest value of one field. The save runs after the debounce delay. */
  change(job: EditJob): void;
  /** Save everything now, for example on blur. */
  flush(): Promise<void>;
  /** The hash the server reported for a field, needed to detect a changed file. */
  seed(slideId: string, field: EditField, hash: string): void;
  status(): EditStatus;
  /** True while there are unsaved edits, so a reload can wait. */
  dirty(): boolean;
  /** Try again after a failure. */
  retry(): Promise<void>;
}

/** Ports of the edit queue: the clock and the save call. */
export interface EditDeps {
  readonly clock: Clock;
  readonly send: (job: EditJob, baseHash: string | null) => Promise<EditResult>;
  readonly onStatus: (s: EditStatus, last: EditResult | null, job: EditJob | null) => void;
}

const keyOf = (j: Pick<EditJob, 'slideId' | 'field'>): string => `${j.slideId}:${j.field}`;

/**
 * Debounced, serial saving of edits. Only the newest value per field is sent. A 409 (stale hash)
 * stops that field and reports `conflict`, so nothing is overwritten and the draft stays in the
 * browser. Failures keep the job for `retry`.
 */
export function createEditQueue(deps: EditDeps): EditQueue {
  const pending = new Map<string, EditJob>();
  const hashes = new Map<string, string>();
  let status: EditStatus = 'idle';
  let cancel: (() => void) | null = null;
  let running: Promise<void> = Promise.resolve();
  const set = (s: EditStatus, last: EditResult | null = null, job: EditJob | null = null): void => {
    status = s;
    deps.onStatus(s, last, job);
  };

  const drain = async (): Promise<void> => {
    while (pending.size > 0) {
      const [key, job] = pending.entries().next().value!;
      pending.delete(key);
      set('saving', null, job);
      const res = await deps.send(job, hashes.get(key) ?? null);
      if (res.ok) hashes.set(key, res.baseHash);
      else {
        // A newer edit of the same field may already wait. Keep that one, otherwise this job.
        if (!pending.has(key)) pending.set(key, job);
        set(res.kind === 'stale' ? 'conflict' : 'failed', res, job);
        return;
      }
      if (pending.size === 0) set('saved', res, job);
    }
  };
  const run = (): Promise<void> => {
    cancel?.();
    cancel = null;
    running = running.then(() => (status === 'conflict' ? undefined : drain()));
    return running;
  };
  return {
    change: (job) => {
      pending.set(keyOf(job), job);
      if (status === 'conflict') return;
      set('dirty', null, job);
      cancel?.();
      cancel = deps.clock.after(NOTES.edit.debounceMs, () => void run());
    },
    flush: run,
    seed: (slideId, field, hash) => void hashes.set(keyOf({ slideId, field }), hash),
    status: () => status,
    dirty: () => pending.size > 0 || status === 'saving',
    retry: () => {
      if (status === 'conflict') return Promise.resolve();
      return run();
    },
  };
}
