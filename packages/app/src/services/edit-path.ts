// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

const SEGMENT = /^(?:[A-Za-z][A-Za-z0-9]*|\d{1,3})$/;
const MAX_DEPTH = 6;
const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);

/** `cards.1.text` or `cards[1].text` as segments, or undefined when the path is not a plain path. */
export function parsePath(path: string): string[] | undefined {
  const parts = path.split(/[.[\]]+/).filter((p) => p !== '');
  if (parts.length === 0 || parts.length > MAX_DEPTH) return undefined;
  return parts.every((p) => SEGMENT.test(p) && !BLOCKED.has(p)) ? parts : undefined;
}

const isIndex = (part: string): boolean => /^\d+$/.test(part);

/**
 * A copy of `root` with the value at `parts` replaced. Only an existing place can be set, so an edit
 * can change text but never add a field or an item. Returns undefined for a place that does not exist.
 */
export function setAt(root: unknown, parts: readonly string[], value: unknown): unknown {
  const [head, ...rest] = parts;
  if (head === undefined) return value;
  if (Array.isArray(root)) {
    const at = isIndex(head) ? Number(head) : -1;
    if (at < 0 || at >= root.length) return undefined;
    const inner = setAt(root[at], rest, value);
    return inner === undefined
      ? undefined
      : (root as unknown[]).map((v, i) => (i === at ? inner : v));
  }
  if (typeof root === 'object' && root !== null && Object.hasOwn(root, head)) {
    const inner = setAt((root as Record<string, unknown>)[head], rest, value);
    return inner === undefined ? undefined : { ...root, [head]: inner };
  }
  return undefined;
}

export const valueAt = (root: unknown, parts: readonly string[]): unknown => {
  let current = root;
  for (const part of parts) {
    if (Array.isArray(current) && isIndex(part)) current = current[Number(part)];
    else if (typeof current === 'object' && current !== null && Object.hasOwn(current, part))
      current = (current as Record<string, unknown>)[part];
    else return undefined;
  }
  return current;
};
