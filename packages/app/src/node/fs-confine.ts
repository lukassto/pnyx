// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { fail, ok } from '@pnyx/core';
import { failWith, problem } from '../errors';
import type { Res } from '../errors';
import type { NodeFs, PathModule } from './fs-node';

const code = (error: unknown): string | undefined =>
  typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : undefined;

/**
 * The path checks of the Node file system port. The resolved real root is cached in this closure,
 * so every check shares one lookup.
 */
export function createConfiner(base: string, fs: NodeFs, path: PathModule) {
  let realBase: string | undefined;
  const inside = (parent: string, child: string): boolean => {
    const rel = path.relative(parent, child);
    return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
  };

  async function realRoot(): Promise<string> {
    realBase ??= await fs.realpath(base).catch(() => base);
    return realBase;
  }

  /** Real path of the deepest ancestor that exists, plus the missing tail. */
  async function realPrefix(abs: string): Promise<string> {
    let current = abs;
    const tail: string[] = [];
    for (;;) {
      try {
        const real = await fs.realpath(current);
        return tail.length === 0 ? real : path.join(real, ...tail.reverse());
      } catch (error) {
        const parent = path.dirname(current);
        if (code(error) !== 'ENOENT' || parent === current) return abs;
        tail.push(path.relative(parent, current));
        current = parent;
      }
    }
  }

  async function confine(input: string): Promise<Res<string>> {
    const abs = path.resolve(base, input);
    const where = { path: input, root: base };
    if (!inside(base, abs)) return failWith('E_FS_OUTSIDE_ROOT', where);
    if (!inside(await realRoot(), await realPrefix(abs)))
      return failWith('E_FS_SYMLINK_ESCAPE', where);
    return ok(abs);
  }

  async function guarded<T>(input: string, use: (abs: string) => Promise<T>): Promise<Res<T>> {
    const abs = await confine(input);
    if (!abs.ok) return abs;
    try {
      return ok(await use(abs.value));
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      return fail([
        code(error) === 'ENOENT'
          ? problem('E_FS_NOT_FOUND', { path: input })
          : problem('E_FS_IO', { path: input, detail }),
      ]);
    }
  }

  return { confine, guarded };
}
