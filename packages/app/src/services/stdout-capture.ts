// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { FsPort } from '../ports';

/** The path a service is given when the output is `-`. Nothing is written there: it is caught. */
export const STDOUT_PATH = '-';

export interface Capture {
  /** The file system with writes to `-` caught and every other call passed on. */
  readonly fs: FsPort;
  /** What was written to `-`, if anything. */
  taken(): string | Uint8Array | undefined;
}

/** Lets a service that writes one file send it to stdout instead, without knowing about stdout. */
export function captureStdout(fs: FsPort): Capture {
  let caught: string | Uint8Array | undefined;
  const wrapped: FsPort = {
    ...fs,
    root: fs.root,
    readText: (p) => fs.readText(p),
    readBytes: (p) => fs.readBytes(p),
    writeText: async (path, text, options) => {
      if (path !== STDOUT_PATH) return fs.writeText(path, text, options);
      caught = text;
      return { ok: true, value: undefined };
    },
    writeBytes: async (path, bytes, options) => {
      if (path !== STDOUT_PATH) return fs.writeBytes(path, bytes, options);
      caught = bytes;
      return { ok: true, value: undefined };
    },
    exists: (p) => fs.exists(p),
    list: (p) => fs.list(p),
    makeDir: (p) => fs.makeDir(p),
    remove: (p) => fs.remove(p),
    absolute: (p) => fs.absolute(p),
  };
  return { fs: wrapped, taken: () => caught };
}
