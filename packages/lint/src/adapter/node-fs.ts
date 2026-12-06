// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { FsPort } from './ports';

const PREFIX = 'pnyx-lint-';

/** Node adapter of `FsPort`, the only module of the package that imports `node:fs`: scratch folders under the system temp folder. */
export function createNodeFs(): FsPort {
  return {
    makeTempDir: () => mkdtemp(join(tmpdir(), PREFIX)),
    async write(dir, path, content) {
      const target = join(dir, path);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, content);
    },
    remove: (dir) => rm(dir, { recursive: true, force: true }),
    url: (dir, path) => pathToFileURL(join(dir, path)).href,
  };
}
