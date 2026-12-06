// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { posix } from 'node:path';

/** Deck paths use `/` on every platform. These helpers keep them that way. */
export const join = (...parts: string[]): string => posix.join(...parts);
/** Folder part of a deck path. */
export const dirname = (path: string): string => posix.dirname(path);
/** Extension of a deck path, with the dot. */
export const extname = (path: string): string => posix.extname(path);
export const normalize = (path: string): string => posix.normalize(path.replaceAll('\\', '/'));

/** The structural subset of `node:path` used for user input, so tests can pass posix or win32. */
export interface PathApi {
  readonly sep: string;
  resolve(...parts: string[]): string;
  relative(from: string, to: string): string;
  isAbsolute(path: string): boolean;
}

/**
 * A user-given path as a `/` path relative to the root. Returns undefined when it leaves the root,
 * which the caller reports as `E_FS_OUTSIDE_ROOT`.
 */
export function relativeToRoot(
  api: PathApi,
  root: string,
  cwd: string,
  input: string,
): string | undefined {
  const absolute = api.resolve(cwd, input);
  const rel = api.relative(root, absolute);
  if (rel === '' || rel === '.') return '.';
  const parts = rel.split(api.sep);
  if (parts[0] === '..' || api.isAbsolute(rel)) return undefined;
  return parts.join('/');
}

/** Resolves a `/` path below a base, refusing `..` that leaves it. */
export function below(base: string, path: string): string | undefined {
  const out = posix.normalize(posix.join(base, path.replaceAll('\\', '/')));
  const root = posix.normalize(base);
  if (root === '.') return out.startsWith('..') || posix.isAbsolute(out) ? undefined : out;
  return out === root || out.startsWith(`${root}/`) ? out : undefined;
}
