// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { userDirs } from '../config/user-dirs';
import type { LogPort, ServiceDeps } from '../ports';
import { createPlaywrightBrowser } from './browser-playwright';
import { createDiagramRenderer } from './diagram';
import { createNodeFs } from './fs-node';
import { createLintLoader } from './lint-loader';
import { defaultImporter } from './module-loader';
import type { Importer } from './module-loader';
import { createPdfLibPort } from './pdf-lib';
import { createRenderer } from './renderer';
import { createSystem, systemClock } from './system';

/** The folder of template packs in this package: `dist/` has it one level up, `src/node/` two. */
function packageTemplatesDir(): string | undefined {
  return ['../builtin-templates/', '../../builtin-templates/']
    .map((rel) => fileURLToPath(new URL(rel, import.meta.url)))
    .find((dir) => existsSync(dir));
}

type NodeProcess = Parameters<typeof createSystem>[1];

export interface NodeDepsOptions {
  /** The folder the services work in. Nothing outside it is read or written. */
  readonly root: string;
  readonly env: NodeJS.ProcessEnv;
  readonly process: NodeProcess;
  /** Where steps and warnings go: stderr for the CLI, stderr without steps for the MCP server. */
  readonly log: LogPort;
  /**
   * Loads the optional packages. The default is `import()` from this package, where the peers of
   * `@pnyx/app` resolve. Tests pass a fake.
   */
  readonly importer?: Importer | undefined;
}

/**
 * The real ports for Node, wired the same way for every binary: the file system below `root`, the
 * renderer, the browser, PDF and lint loaders, the home folder (where agents keep their config
 * and skills) and the per-user template, presenter layout and state folders.
 */
export function createNodeDeps(options: NodeDepsOptions): ServiceDeps {
  const importer = options.importer ?? defaultImporter;
  const fs = createNodeFs(options.root);
  const browser = createPlaywrightBrowser(importer);
  const home = homedir();
  const packs = packageTemplatesDir();
  const dirs = userDirs({
    env: (name) => options.env[name],
    platform: options.process.platform,
    home,
  });
  return {
    fs,
    clock: systemClock,
    log: options.log,
    renderer: createRenderer(),
    browser,
    diagrams: createDiagramRenderer({ browser, fs, from: fs.root }),
    pdf: createPdfLibPort(importer),
    lint: createLintLoader(importer, options.env),
    system: createSystem(options.env, options.process, importer),
    ...(home === '' ? {} : { userHome: createNodeFs(home) }),
    ...(dirs.templates === undefined ? {} : { userTemplates: createNodeFs(dirs.templates) }),
    ...(dirs.presenterLayouts === undefined
      ? {}
      : { userLayouts: createNodeFs(dirs.presenterLayouts) }),
    ...(packs === undefined ? {} : { packageTemplates: createNodeFs(packs) }),
    ...(dirs.state === undefined ? {} : { userState: createNodeFs(dirs.state) }),
  };
}
