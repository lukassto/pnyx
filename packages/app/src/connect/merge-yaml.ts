// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { isMap, parseDocument } from 'yaml';
import { sameJson } from './merge-types';
import type { MergeResult } from './merge-types';

/**
 * Puts one server into a YAML file below the keys of `path`. The document is edited in place, so
 * comments and the order of the other keys stay.
 */
export function mergeYaml(
  text: string | undefined,
  path: readonly string[],
  name: string,
  value: unknown,
): MergeResult {
  const before = text ?? '';
  const doc = parseDocument(before);
  const error = doc.errors[0];
  if (error !== undefined) return { detail: error.message.split('\n')[0] ?? 'not valid YAML' };
  if (doc.contents !== null && !isMap(doc.contents))
    return { detail: 'the top level is not a mapping' };
  const full = [...path, name];
  try {
    const current = doc.getIn(full);
    const asJson = (current as { toJSON?: () => unknown } | undefined)?.toJSON?.() ?? current;
    if (current !== undefined && sameJson(asJson, value))
      return { before, after: before, changed: false };
    doc.setIn(full, value);
    return { before, after: doc.toString({ lineWidth: 0 }), changed: true };
  } catch (error) {
    return { detail: error instanceof Error ? error.message : 'cannot edit the document' };
  }
}
