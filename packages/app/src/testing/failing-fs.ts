// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { failWith } from '../errors';
import type { FsPort } from '../ports';

/** Wraps a file system so that writes to the paths `match` selects fail like a read-only folder. */
export function failingWrites<T extends FsPort>(fs: T, match: (path: string) => boolean): T {
  const refuse = (path: string) => failWith('E_FS_OUTSIDE_ROOT', { path, root: fs.root });
  return {
    ...fs,
    writeText: (path, text) =>
      match(path) ? Promise.resolve(refuse(path)) : fs.writeText(path, text),
    writeBytes: (path, bytes) =>
      match(path) ? Promise.resolve(refuse(path)) : fs.writeBytes(path, bytes),
  };
}
