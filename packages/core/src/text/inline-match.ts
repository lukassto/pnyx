// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type { InlineNode } from './inline';

const ICON_MAX = DEFAULTS.visuals.maxIconName;
const ICON = /^:icon\{([^{}\n]{0,80})\}/;
const ICON_NAME = /^(?:([a-z][a-z0-9-]{0,19}):)?([a-z][a-z0-9-]*)$/;

/** Reads `:icon{...}` at `start`. `node` is missing when the name is invalid. */
export function matchIcon(
  s: string,
  start: number,
): { node?: InlineNode; raw: string; end: number } | undefined {
  const m = ICON.exec(s.slice(start, start + 90));
  if (m === null) return undefined;
  const raw = m[1] ?? '';
  const parts = ICON_NAME.exec(raw);
  const end = start + m[0].length;
  if (parts === null || raw.length > ICON_MAX) return { raw, end };
  const node: InlineNode =
    parts[1] === undefined
      ? { t: 'icon', name: parts[2] ?? '' }
      : { t: 'icon', pack: parts[1], name: parts[2] ?? '' };
  return { node, raw, end };
}

/** Reads `[label](href)` at `start`, with balanced parentheses in the target. */
export function matchLink(
  s: string,
  start: number,
): { label: string; href: string; end: number } | undefined {
  const mid = s.indexOf('](', start + 1);
  if (mid <= start + 1) return undefined;
  let depth = 1;
  let close = -1;
  for (let j = mid + 2; j < s.length && close < 0; j += 1) {
    if (s[j] === '(') depth += 1;
    else if (s[j] === ')') depth -= 1;
    if (depth === 0) close = j;
  }
  if (close < 0) return undefined;
  return { label: s.slice(start + 1, mid), href: s.slice(mid + 2, close), end: close + 1 };
}

/** The index of the mark that closes emphasis opened at `start`, or -1. */
export function findEmphasisEnd(s: string, start: number, mark: string): number {
  for (let j = start + 1; j < s.length; j += 1) {
    if (s[j] !== mark || s[j - 1] === '\\') continue;
    const next = s[j + 1];
    const closes = mark === '*' ? next !== '*' : next === undefined || !/[\p{L}\p{N}]/u.test(next);
    if (closes && j > start + 1 && s[start + 1] !== ' ' && s[j - 1] !== ' ') return j;
  }
  return -1;
}
