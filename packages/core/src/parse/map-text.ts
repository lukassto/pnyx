// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { OwnerTrust } from '../validate/trust';

/** Applies `fn` to every string value, not to keys. Returns a new structure. */
export function mapStrings(value: unknown, fn: (text: string) => string): unknown {
  if (typeof value === 'string') return fn(value);
  if (Array.isArray(value)) return value.map((item: unknown) => mapStrings(item, fn));
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, mapStrings(item, fn)]),
    );
  }
  return value;
}

/** Options of the deck.md parser. */
export interface ParseOptions {
  /** Rewrites every text value before validation. Templates use it to fill placeholders. */
  mapText?: (text: string) => string;
  /**
   * The trust setting of the owner, never of the deck. It caps and defaults `meta.trust`, and
   * above `strict` (free mode) word limits are warnings instead of errors.
   */
  owner?: OwnerTrust;
}
