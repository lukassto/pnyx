// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { failWith } from '../errors';
import type { LintPort } from '../ports';
import { defaultImporter, tryImport } from './module-loader';
import type { Importer } from './module-loader';

/** The parts of `@pnyx/lint` the CLI uses. The package owns the rules, the CLI only runs them. */
interface LintModule {
  createPlaywrightPort(options: { env: Record<string, string | undefined> }): {
    close(): Promise<void>;
  };
  createNodeFs(): unknown;
  createBrowserLint(deps: { browser: unknown; fs: unknown }): {
    lintDeck: (
      output: unknown,
      options: { assets: unknown; trust: string },
    ) => Promise<ReturnType<LintPort['run']> extends Promise<infer R> ? R : never>;
  };
}

export function createLintLoader(
  importer: Importer = defaultImporter,
  env: Record<string, string | undefined> = {},
): LintPort {
  return {
    async run(input) {
      const mod = await tryImport<Partial<LintModule>>(importer, '@pnyx/lint');
      if (
        mod?.createBrowserLint === undefined ||
        mod.createPlaywrightPort === undefined ||
        mod.createNodeFs === undefined
      )
        return failWith('E_CLI_DEP_LINT');
      const browser = mod.createPlaywrightPort({ env });
      try {
        const lint = mod.createBrowserLint({ browser, fs: mod.createNodeFs() });
        return await lint.lintDeck(input.rendered, { assets: input.assets, trust: input.trust });
      } finally {
        await browser.close();
      }
    },
  };
}
