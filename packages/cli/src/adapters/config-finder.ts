// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_DEFAULTS } from '@pnyx/app';
import type { FoundConfig } from '../cli/host';

interface FinderDeps {
  readFile(path: string): Promise<string>;
  readonly path: {
    resolve(...parts: string[]): string;
    dirname(path: string): string;
    join(...parts: string[]): string;
  };
}

/** Finds `pnyx.config.yaml` in the folder or the nearest parent, or reads the explicit file. */
export async function findConfigFile(
  deps: FinderDeps,
  start: string,
  explicit?: string,
): Promise<FoundConfig | undefined> {
  const { path } = deps;
  if (explicit !== undefined) {
    const file = path.resolve(start, explicit);
    return { dir: path.dirname(file), file, text: await deps.readFile(file) };
  }
  let dir = path.resolve(start);
  for (;;) {
    const file = path.join(dir, APP_DEFAULTS.files.config);
    try {
      return { dir, file, text: await deps.readFile(file) };
    } catch {
      const parent = path.dirname(dir);
      if (parent === dir) return undefined;
      dir = parent;
    }
  }
}
