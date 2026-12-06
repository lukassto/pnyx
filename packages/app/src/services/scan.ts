// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_DEFAULTS } from '../config/defaults';
import { join } from '../paths';
import type { FsPort } from '../ports';
import { formatOf } from './formats';
import type { FormatDef } from './formats';

export interface Found {
  readonly path: string;
  readonly format: FormatDef;
}

const S = APP_DEFAULTS.scan;

/** The files below the project root that have a format version, bounded in depth and count. */
export async function scanProject(
  fs: FsPort,
  start = '.',
  formats?: readonly FormatDef[],
): Promise<readonly Found[]> {
  const out: Found[] = [];
  const walk = async (dir: string, depth: number): Promise<void> => {
    if (depth > S.maxDepth || out.length >= S.maxFiles) return;
    const listed = await fs.list(dir);
    if (!listed.ok) return;
    for (const entry of listed.value) {
      const path = dir === '.' ? entry.name : join(dir, entry.name);
      if (entry.kind === 'dir') {
        if (!(S.skip as readonly string[]).includes(entry.name)) await walk(path, depth + 1);
      } else if (entry.kind === 'file') {
        const format = formatOf(path, formats);
        if (format !== undefined && out.length < S.maxFiles) out.push({ path, format });
      }
    }
  };
  await walk(start, 0);
  return out;
}
