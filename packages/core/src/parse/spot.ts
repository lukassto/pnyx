// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { LOOK_KEYS } from '../schema/extend';

const SPOT = new Set<string>(LOOK_KEYS.map((key) => `_${key}`));

/**
 * The spot form of a look field: `_background: aurora` holds for this slide only. It becomes
 * `background` with `applies: this`, which is how the schema and the serializer keep it.
 * Other `_` keys stay as they are, so the schema reports them as unknown fields.
 */
export function expandSpotFields(fields: Record<string, unknown>): Record<string, unknown> {
  const keys = Object.keys(fields).filter((key) => SPOT.has(key));
  if (keys.length === 0) return fields;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fields)) {
    if (SPOT.has(key)) out[key.slice(1)] = value;
    else out[key] = value;
  }
  out.applies = 'this';
  return out;
}
