// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import { APP_DEFAULTS } from '../config/defaults';
import { failWith } from '../errors';
import type { Res } from '../errors';
import type { FsPort, LayoutFilesPort, LayoutScope } from '../ports';

/** A layout file name: lower case letters, digits and dashes, then `.pnyx`. No folder, no dot first. */
export const LAYOUT_FILE = /^[a-z0-9][a-z0-9-]{0,62}\.pnyx$/;

export interface LayoutFilesInput {
  /** The per-user presenter layout folder, confined to it. Absent when there is no home. */
  readonly user?: FsPort | undefined;
  /** The project, confined to its root. */
  readonly project: FsPort;
  /** The folder of the deck file, relative to the project root, `.` for the root itself. */
  readonly deckDir: string;
  /** The home folder, written as `~` in the folder shown to the presenter. */
  readonly home?: string | undefined;
}

/** The folder of a scope as shown: the home folder as `~`, the project folder relative. */
function shown(input: LayoutFilesInput, scope: LayoutScope, sep: string): string {
  const dir = APP_DEFAULTS.files.presenterLayoutsDir;
  if (scope === 'project')
    return input.deckDir === '.' || input.deckDir === ''
      ? `./${dir}/`
      : `./${input.deckDir}/${dir}/`;
  const root = input.user?.root ?? '';
  const home = input.home ?? '';
  const tilde = home !== '' && root.startsWith(home) ? `~${root.slice(home.length)}` : root;
  return `${tilde}${sep}`;
}

/**
 * The presenter layout folders over two confined file systems: the user folder itself, and
 * `presenter-layouts/` next to the deck. Names other than plain layout file names are refused
 * before they reach a file system, which confines them again.
 */
export function createLayoutFiles(input: LayoutFilesInput): LayoutFilesPort {
  const dir = APP_DEFAULTS.files.presenterLayoutsDir;
  const base = input.deckDir === '.' || input.deckDir === '' ? dir : `${input.deckDir}/${dir}`;
  const sep = (input.user?.root ?? '').includes('\\') ? '\\' : '/';
  const where = (scope: LayoutScope): { fs: FsPort; folder: string } | undefined =>
    scope === 'project'
      ? { fs: input.project, folder: base }
      : input.user === undefined
        ? undefined
        : { fs: input.user, folder: '.' };
  const named = <T>(
    scope: LayoutScope,
    file: string,
    use: (fs: FsPort, path: string) => Promise<Res<T>>,
  ): Promise<Res<T>> => {
    const at = where(scope);
    if (at === undefined || !LAYOUT_FILE.test(file))
      return Promise.resolve(
        failWith('E_FS_OUTSIDE_ROOT', { path: file, root: shown(input, scope, sep) }),
      );
    return use(at.fs, at.folder === '.' ? file : `${at.folder}/${file}`);
  };
  return {
    has: (scope) => where(scope) !== undefined,
    where: (scope) => shown(input, scope, sep),
    async list(scope) {
      const at = where(scope);
      if (at === undefined || !(await at.fs.exists(at.folder))) return ok([]);
      const entries = await at.fs.list(at.folder);
      if (!entries.ok) return entries;
      return ok(entries.value.filter((e) => e.kind === 'file').map((e) => e.name));
    },
    read: (scope, file) => named(scope, file, (fs, path) => fs.readText(path)),
    write: (scope, file, text) => named(scope, file, (fs, path) => fs.writeText(path, text)),
    exists: async (scope, file) => {
      const found = await named(scope, file, async (fs, path) => ok(await fs.exists(path)));
      return found.ok && found.value;
    },
    remove: (scope, file) => named(scope, file, (fs, path) => fs.remove(path)),
  };
}
