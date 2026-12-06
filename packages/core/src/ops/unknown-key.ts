// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { closest } from '../issues/suggest';
import { hint } from '../messages/hints';
import { commonSlideFields, describeSlideTypes } from '../schema/describe';
import { OP_KEYS } from './schema';

/** Where a misplaced key of an operation belongs, by operation. */
const PARENT: Readonly<Record<string, string>> = { addSlide: 'slide', updateSlide: 'patch' };

const slideFieldNames = (): Set<string> =>
  new Set([
    ...commonSlideFields(),
    ...describeSlideTypes().flatMap((t) => t.fields.map((f) => f.name)),
  ]);

/**
 * The fix for an unknown key of an operation. A key that is a slide field belongs inside `slide` or
 * `patch`: such a key is the usual way to lose text silently, so it gets its own message.
 */
export function suggestOperationKey(op: unknown, key: string): string {
  const known = typeof op === 'string' ? OP_KEYS[op] : undefined;
  const parent = typeof op === 'string' ? PARENT[op] : undefined;
  if (parent !== undefined && slideFieldNames().has(key))
    return hint('belongsInside', { key, parent });
  const near = known === undefined ? undefined : closest(key, known);
  return near === undefined ? hint('removeOrSpell') : hint('didYouMean', { near });
}
