// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import { failWith } from '../errors';
import type { LayoutFilesPort, LayoutScope } from '../ports';
import { LAYOUT_FILE } from '../services/layout-files';

export interface MemoryLayoutFilesInput {
  readonly user?: Record<string, string>;
  readonly project?: Record<string, string>;
  /** Leave the user scope out, as on a machine without a home folder. */
  readonly noUser?: boolean;
}

/** An in-memory presenter layout store for tests, with the name checks of the real one. */
export function memoryLayoutFiles(
  input: MemoryLayoutFilesInput = {},
): LayoutFilesPort & { readonly files: Record<LayoutScope, Map<string, string>> } {
  const files: Record<LayoutScope, Map<string, string>> = {
    user: new Map(Object.entries(input.user ?? {})),
    project: new Map(Object.entries(input.project ?? {})),
  };
  const has = (scope: LayoutScope): boolean => scope === 'project' || input.noUser !== true;
  const where = (scope: LayoutScope): string =>
    scope === 'user' ? '~/.config/pnyx/presenter-layouts/' : './presenter-layouts/';
  const bad = (scope: LayoutScope, file: string): boolean => !has(scope) || !LAYOUT_FILE.test(file);
  const refuse = (scope: LayoutScope, file: string) =>
    failWith('E_FS_OUTSIDE_ROOT', { path: file, root: where(scope) });
  return {
    files,
    has,
    where,
    list: (scope) => Promise.resolve(ok(has(scope) ? [...files[scope].keys()].sort() : [])),
    read(scope, file) {
      if (bad(scope, file)) return Promise.resolve(refuse(scope, file));
      const text = files[scope].get(file);
      return Promise.resolve(
        text === undefined ? failWith('E_FS_NOT_FOUND', { path: file }) : ok(text),
      );
    },
    write(scope, file, text) {
      if (bad(scope, file)) return Promise.resolve(refuse(scope, file));
      files[scope].set(file, text);
      return Promise.resolve(ok(undefined));
    },
    exists: (scope, file) => Promise.resolve(!bad(scope, file) && files[scope].has(file)),
    remove(scope, file) {
      if (bad(scope, file)) return Promise.resolve(refuse(scope, file));
      files[scope].delete(file);
      return Promise.resolve(ok(undefined));
    },
  };
}
