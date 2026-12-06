// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import { failWith } from '../errors';
import type { Res } from '../errors';
import { normalize } from '../paths';
import type { DirEntry, FsPort } from '../ports';

const enc = new TextEncoder();

/** The entries directly below the folder `k`. An empty folder other than the root does not exist. */
function listDir(files: Map<string, Uint8Array>, k: string, path: string): Res<DirEntry[]> {
  const prefix = k === '' ? '' : `${k}/`;
  const seen = new Map<string, DirEntry>();
  for (const f of files.keys()) {
    if (!f.startsWith(prefix) || f === k) continue;
    const rest = f.slice(prefix.length);
    const name = rest.split('/')[0] ?? '';
    seen.set(name, { name, kind: rest.includes('/') ? 'dir' : 'file' });
  }
  return seen.size === 0 && k !== ''
    ? failWith('E_FS_NOT_FOUND', { path })
    : ok([...seen.values()].sort((a, b) => a.name.localeCompare(b.name)));
}

/** An in-memory FsPort for service tests. Paths that leave the root fail like the real adapter. */
export function memoryFs(
  initial: Record<string, string | Uint8Array> = {},
  root = '/project',
): FsPort & { files: Map<string, Uint8Array> } {
  const files = new Map<string, Uint8Array>();
  const key = (p: string): string | undefined => {
    const n = normalize(p).replace(/^\.\//, '');
    return n.startsWith('..') || n.startsWith('/') ? undefined : n === '.' ? '' : n;
  };
  const put = (p: string, v: string | Uint8Array): void =>
    void files.set(key(p) ?? '', typeof v === 'string' ? enc.encode(v) : v);
  for (const [p, v] of Object.entries(initial)) put(p, v);
  const guard = <T>(p: string, use: (k: string) => Res<T>): Res<T> => {
    const k = key(p);
    return k === undefined ? failWith('E_FS_OUTSIDE_ROOT', { path: p, root }) : use(k);
  };
  return {
    files,
    root,
    readBytes: (p) =>
      Promise.resolve(
        guard(p, (k) => {
          const v = files.get(k);
          return v === undefined ? failWith('E_FS_NOT_FOUND', { path: p }) : ok(v);
        }),
      ),
    readText: (p) =>
      Promise.resolve(
        guard(p, (k) => {
          const v = files.get(k);
          return v === undefined
            ? failWith('E_FS_NOT_FOUND', { path: p })
            : ok(new TextDecoder().decode(v));
        }),
      ),
    writeBytes: (p, v) =>
      Promise.resolve(
        guard(p, (k) => {
          files.set(k, v);
          return ok(undefined);
        }),
      ),
    writeText: (p, v) =>
      Promise.resolve(
        guard(p, (k) => {
          files.set(k, enc.encode(v));
          return ok(undefined);
        }),
      ),
    exists: (p) =>
      Promise.resolve(
        ((k) =>
          k !== undefined &&
          (files.has(k) || [...files.keys()].some((f) => f.startsWith(`${k}/`))))(key(p)),
      ),
    list: (p) => Promise.resolve(guard(p, (k) => listDir(files, k, p))),
    makeDir: () => Promise.resolve(ok(undefined)),
    remove: (p) =>
      Promise.resolve(
        guard(p, (k) => {
          for (const f of [...files.keys()]) if (f === k || f.startsWith(`${k}/`)) files.delete(f);
          return ok(undefined);
        }),
      ),
    absolute: (p) => Promise.resolve(guard(p, (k) => ok(`${root}/${k}`))),
  };
}

export const textOf = (
  fs: { files: Map<string, Uint8Array> },
  path: string,
): string | undefined => {
  const v = fs.files.get(path);
  return v === undefined ? undefined : new TextDecoder().decode(v);
};
