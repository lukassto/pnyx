// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** A config file before and after the pnyx entry was merged in. */
export interface Merged {
  readonly before: string;
  readonly after: string;
  /** False when the file already holds exactly this entry. */
  readonly changed: boolean;
}

/** A merge that cannot be done safely: the file is left as it is. */
export interface MergeFailure {
  readonly detail: string;
}

export type MergeResult = Merged | MergeFailure;

export const isFailure = (r: MergeResult): r is MergeFailure => 'detail' in r;

/** Whether two JSON values are the same, whatever the order of the keys. */
export function sameJson(a: unknown, b: unknown): boolean {
  const norm = (v: unknown): unknown =>
    Array.isArray(v)
      ? v.map(norm)
      : typeof v === 'object' && v !== null
        ? Object.fromEntries(
            Object.entries(v)
              .sort(([x], [y]) => x.localeCompare(y))
              .map(([k, x]) => [k, norm(x)]),
          )
        : v;
  return JSON.stringify(norm(a)) === JSON.stringify(norm(b));
}
