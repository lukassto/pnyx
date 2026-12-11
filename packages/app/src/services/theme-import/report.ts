// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { importNote } from '../../messages/theme-import';
import type { NoteKey } from '../../messages/theme-import';
import type { Params } from '../../messages/fill';

export type Status = 'taken' | 'approximated' | 'unmapped';

/** One decision of the import: what happened to one field and why. */
export interface ReportItem {
  readonly status: Status;
  /** The theme field, such as `colors.bg` or `fonts.heading`. */
  readonly field: string;
  readonly note: string;
}

/** What the import refused to use. Counted, never read. */
export interface Ignored {
  scripts: number;
  handlers: number;
  frames: number;
  remote: number;
  imports: number;
  blocked: number;
}

/** Collects the decisions in the order they are made. */
export interface Reporter {
  readonly items: ReportItem[];
  add(status: Status, field: string, key: NoteKey, params?: Params): void;
}

export function createReporter(): Reporter {
  const items: ReportItem[] = [];
  return {
    items,
    add: (status, field, key, params) =>
      void items.push({ status, field, note: importNote(key, params) }),
  };
}

export const emptyIgnored = (): Ignored => ({
  scripts: 0,
  handlers: 0,
  frames: 0,
  remote: 0,
  imports: 0,
  blocked: 0,
});
