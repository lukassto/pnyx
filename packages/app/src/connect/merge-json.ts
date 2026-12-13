// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { sameJson } from './merge-types';
import type { MergeResult } from './merge-types';

type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

/** The indentation the file uses, so the rewrite does not reformat what it does not touch. */
const indentOf = (text: string): string | number => /^([ \t]+)\S/m.exec(text)?.[1] ?? 2;

/**
 * Puts one server into a JSON file below the keys of `path`, leaving every other key where it is.
 * Comments and trailing commas are not JSON, so such a file is refused instead of being rewritten.
 */
export function mergeJson(
  text: string | undefined,
  path: readonly string[],
  name: string,
  value: unknown,
): MergeResult {
  const before = text ?? '';
  let root: unknown = {};
  if (before.trim() !== '') {
    try {
      root = JSON.parse(before);
    } catch (error) {
      return { detail: error instanceof Error ? error.message : 'not valid JSON' };
    }
  }
  if (!isObj(root)) return { detail: 'the top level is not an object' };
  let table: Obj = root;
  for (const key of path) {
    const next = table[key] ?? {};
    if (!isObj(next)) return { detail: `"${key}" is not an object` };
    table[key] = next;
    table = next;
  }
  if (sameJson(table[name], value)) return { before, after: before, changed: false };
  table[name] = value;
  return { before, after: `${JSON.stringify(root, null, indentOf(before))}\n`, changed: true };
}
