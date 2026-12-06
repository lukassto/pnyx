// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { MarkDraft } from './session-types';

/** Your own strokes and marks in order, so undo takes the newest one on a slide. */
export interface OwnEntry {
  readonly of: 'stroke' | 'mark';
  readonly target: string;
  readonly slide: number;
}

/** What an undo removed, kept so redo can put it back. */
export type Undone = { readonly slide: number } & (
  | {
      readonly of: 'stroke';
      readonly tool: 'pen' | 'highlighter';
      readonly color: number;
      readonly pts: readonly number[];
    }
  | { readonly of: 'mark'; readonly mark: MarkDraft }
);

/** Remove and return the last element for which `pick` is true. */
export function takeLast<T>(list: T[], pick: (item: T) => boolean): T | undefined {
  for (let i = list.length - 1; i >= 0; i--) {
    const item = list[i] as T;
    if (pick(item)) return list.splice(i, 1)[0];
  }
  return undefined;
}
