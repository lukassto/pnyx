// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import type { Res } from '../errors';
import { join } from '../paths';
import type { FsPort } from '../ports';

/** A file that a command wrote or lists: its path and its size in bytes. */
export interface FileEntry {
  readonly path: string;
  readonly bytes: number;
}

/** The size of a text once written as UTF-8. */
export const textBytes = (text: string): number => new TextEncoder().encode(text).length;

/** Every file below a folder, as paths relative to it. */
export async function walk(
  fs: Pick<FsPort, 'list'>,
  dir: string,
  prefix = '',
): Promise<Res<string[]>> {
  const entries = await fs.list(prefix === '' ? dir : join(dir, prefix));
  if (!entries.ok) return entries;
  const out: string[] = [];
  for (const entry of entries.value) {
    const rel = prefix === '' ? entry.name : join(prefix, entry.name);
    if (entry.kind === 'file') out.push(rel);
    else if (entry.kind === 'dir') {
      const inner = await walk(fs, dir, rel);
      if (!inner.ok) return inner;
      out.push(...inner.value);
    }
  }
  return ok(out);
}

/** Copies files between two ports. Existing targets are kept unless `overwrite`. */
export async function copyFiles(
  from: Pick<FsPort, 'readBytes'>,
  to: Pick<FsPort, 'writeBytes' | 'exists'>,
  pairs: readonly { from: string; to: string }[],
  overwrite: boolean,
): Promise<Res<FileEntry[]>> {
  const written: FileEntry[] = [];
  for (const pair of pairs) {
    if (!overwrite && (await to.exists(pair.to))) continue;
    const bytes = await from.readBytes(pair.from);
    if (!bytes.ok) return bytes;
    const result = await to.writeBytes(pair.to, bytes.value);
    if (!result.ok) return result;
    written.push({ path: pair.to, bytes: bytes.value.length });
  }
  return ok(written);
}
