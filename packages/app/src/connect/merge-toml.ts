// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { toml } from '../clients/format';
import type { TreeMap } from '../clients/format';
import { tomlProblem } from './toml-check';
import type { MergeResult } from './merge-types';

const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Puts one server into a TOML file as the table `[<path>.<name>]` with its sub-tables. The lines
 * of the other tables are copied untouched, so comments and order stay. A file that spells the
 * servers as dotted keys or an inline table is refused, because that cannot be edited by lines.
 */
export function mergeToml(
  text: string | undefined,
  path: readonly string[],
  name: string,
  value: Readonly<Record<string, unknown>>,
): MergeResult {
  const before = text ?? '';
  const problem = tomlProblem(before);
  if (problem !== undefined) return { detail: problem };
  const parent = path.join('.');
  if (new RegExp(`^\\s*${escape(parent)}\\s*(=|\\.)`, 'm').test(before))
    return { detail: `"${parent}" is written as a dotted key or an inline table` };
  const block = toml(`${parent}.${name}`, value as TreeMap).split('\n');
  const own = new RegExp(
    `^\\[\\s*${escape(parent)}\\s*\\.\\s*["']?${escape(name)}["']?\\s*(\\.[^\\]]*)?\\]`,
  );
  const lines = before === '' ? [] : before.replace(/\n$/, '').split('\n');
  const start = lines.findIndex((l) => own.test(l.trim()));
  let end = start;
  if (start >= 0) {
    end = start + 1;
    while (
      end < lines.length &&
      !(/^\s*\[/.test(lines[end] ?? '') && !own.test((lines[end] ?? '').trim()))
    )
      end++;
    const old = lines.slice(start, end).filter((l) => l.trim() !== '' && !l.trim().startsWith('#'));
    if (old.map((l) => l.trim()).join('\n') === block.filter((l) => l !== '').join('\n'))
      return { before, after: before, changed: false };
  }
  const merged =
    start >= 0
      ? [...lines.slice(0, start), ...block, '', ...lines.slice(end)]
      : [...lines, ...(lines.length > 0 ? [''] : []), ...block];
  const after = `${merged.join('\n').replace(/\n+$/, '')}\n`;
  return { before, after, changed: true };
}
