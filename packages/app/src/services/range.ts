// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import { failWith } from '../errors';
import type { Res } from '../errors';

/** Parses `3`, `2-5` or `1,4-6` into sorted unique 1-based numbers within `total`. */
export function parseRange(value: string, total: number): Res<readonly number[]> {
  const out = new Set<number>();
  for (const part of value.split(',')) {
    const m = /^\s*(\d+)(?:\s*-\s*(\d+))?\s*$/.exec(part);
    const from = Number(m?.[1]);
    const to = Number(m?.[2] ?? m?.[1]);
    if (m === null || from < 1 || to < from || to > total)
      return failWith('E_CLI_RANGE_INVALID', { value });
    for (let n = from; n <= to; n++) out.add(n);
  }
  return ok([...out].sort((a, b) => a - b));
}
