// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { randomBytes } from 'node:crypto';
import * as nodeFs from 'node:fs/promises';
import * as nodePath from 'node:path';
import { ok } from '@pnyx/core';
import { APP_DEFAULTS } from '../config/defaults';
import { failWith } from '../errors';
import type { Res } from '../errors';
import type { PathApi } from '../paths';
import type { DirEntry, FsPort, WriteOptions } from '../ports';
import { createConfiner } from './fs-confine';

export type NodeFs = Pick<
  typeof nodeFs,
  'realpath' | 'readFile' | 'writeFile' | 'rename' | 'mkdir' | 'rm' | 'readdir' | 'stat' | 'lstat'
>;
export type PathModule = PathApi & Pick<typeof nodePath, 'dirname' | 'join'>;

export interface NodeFsOptions {
  readonly fs?: NodeFs;
  readonly path?: PathModule;
  readonly maxReadBytes?: number;
}

/**
 * File access confined to `root`. Every call checks the path twice: lexically, and again after
 * resolving links, so a link inside the project that points out of it is refused. A link that
 * changes between the check and the use cannot be ruled out, which is why the CLI does not run as
 * a service.
 */
export function createNodeFs(root: string, options: NodeFsOptions = {}): FsPort {
  const fs = options.fs ?? nodeFs;
  const path = options.path ?? nodePath;
  const maxRead = options.maxReadBytes ?? APP_DEFAULTS.limits.maxReadBytes;
  const base = path.resolve(root);
  const { confine, guarded } = createConfiner(base, fs, path);

  async function readBytes(input: string): Promise<Res<Uint8Array>> {
    const size = await guarded(input, async (abs) => (await fs.stat(abs)).size);
    if (!size.ok) return size;
    if (size.value > maxRead) return failWith('E_FS_TOO_LARGE', { path: input, max: maxRead });
    return guarded(input, async (abs) => new Uint8Array(await fs.readFile(abs)));
  }

  async function writeBytes(
    input: string,
    bytes: Uint8Array | string,
    options: WriteOptions = {},
  ): Promise<Res<void>> {
    return guarded(input, async (abs) => {
      await fs.mkdir(path.dirname(abs), { recursive: true });
      // Write beside the target and rename, so a crash never leaves half a file.
      const temp = `${abs}.${randomBytes(4).toString('hex')}.tmp`;
      await fs.writeFile(temp, bytes, options.mode === undefined ? {} : { mode: options.mode });
      await fs.rename(temp, abs);
    });
  }

  return {
    root: base,
    readBytes,
    async readText(input) {
      const bytes = await readBytes(input);
      return bytes.ok ? ok(new TextDecoder().decode(bytes.value)) : bytes;
    },
    writeBytes,
    writeText: writeBytes,
    async exists(input) {
      const abs = await confine(input);
      if (!abs.ok) return false;
      return fs.stat(abs.value).then(
        () => true,
        () => false,
      );
    },
    async list(input) {
      return guarded(input, async (abs) => {
        const entries = await fs.readdir(abs, { withFileTypes: true });
        return entries
          .map<DirEntry>((e) => ({
            name: e.name,
            kind: e.isDirectory() ? 'dir' : e.isFile() ? 'file' : 'other',
          }))
          .sort((a, b) => a.name.localeCompare(b.name));
      });
    },
    makeDir: (input) =>
      guarded(input, async (abs) => {
        await fs.mkdir(abs, { recursive: true });
      }),
    remove: (input) =>
      guarded(input, async (abs) => {
        await fs.rm(abs, { recursive: true, force: true });
      }),
    absolute: confine,
  };
}
