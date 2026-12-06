// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { setAt, valueAt } from './edit-path';

/** The id and the type identify a slide, the notes have their own field. */
const SKIPPED = new Set(['id', 'type', 'notes']);

interface Leaf {
  readonly parts: readonly string[];
  readonly text: string;
}

function leaves(value: unknown, parts: readonly string[], out: Leaf[]): void {
  if (typeof value === 'string') out.push({ parts, text: value });
  else if (Array.isArray(value))
    value.forEach((v, i) => {
      leaves(v, [...parts, String(i)], out);
    });
  else if (typeof value === 'object' && value !== null)
    for (const [key, v] of Object.entries(value)) leaves(v, [...parts, key], out);
}

/**
 * Replaces `before` by `after` in the one text field of the slide that holds it exactly once.
 * Returns the operation patch, or undefined when `before` is missing or appears more than once.
 */
export function replaceOnce(
  slide: object,
  before: string,
  after: string,
): Record<string, unknown> | undefined {
  const found: Leaf[] = [];
  for (const [key, value] of Object.entries(slide))
    if (!SKIPPED.has(key)) leaves(value, [key], found);
  const hits = found.flatMap((leaf) => {
    const count = leaf.text.split(before).length - 1;
    return count === 0 ? [] : [{ leaf, count }];
  });
  const hit = hits[0];
  if (hits.length !== 1 || hit?.count !== 1) return undefined;
  const { parts, text } = hit.leaf;
  const top = parts[0];
  if (top === undefined) return undefined;
  const next = setAt(
    valueAt(slide, [top]),
    parts.slice(1),
    text.replace(before, () => after),
  );
  return next === undefined ? undefined : { [top]: next };
}
