// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import {
  applyOperationsService,
  buildService,
  initService,
  layoutList,
  loadDeck,
  renderImagesService,
  templateList,
  validateService,
} from '@pnyx/app';
import type { ServiceDeps } from '@pnyx/app';
import { MCP_DEFAULTS } from '../config/defaults';
import type { DeckServices } from '../ports';
import { lintReport } from './lint-report';
import { templateDetail } from './template-detail';

const F = MCP_DEFAULTS.files;

/** Maps the tool ports to the services of `@pnyx/app`, so the server and the CLI run the same code. */
export function createAppServices(deps: ServiceDeps): DeckServices {
  return {
    init: (input) =>
      initService(deps, { ...input, eject: false, force: false, templatesDir: F.templatesDir }),
    load: async (arg) => {
      const loaded = await loadDeck(deps, arg);
      return loaded.ok ? ok({ ...loaded.value }) : loaded;
    },
    apply: (input) => applyOperationsService(deps, input),
    validate: (input) => validateService(deps, input),
    lint: (input) => lintReport(deps, { deck: input.deck, outputDir: F.outputDir }),
    exists: (path) => deps.fs.exists(path),
    remove: (path) => deps.fs.remove(path),
    async build(input) {
      const built = await buildService(deps, {
        deck: input.deck,
        output: input.output,
        singleFile: input.singleFile,
        lint: !input.noLint,
      });
      return built.ok
        ? ok({
            output: built.value.output,
            files: built.value.files,
            warnings: built.value.warnings,
            lint: built.value.lint,
          })
        : built;
    },
    shots: (input) => renderImagesService(deps, { ...input, tempDir: MCP_DEFAULTS.tempDir }),
    layouts: (dir) => layoutList(deps, dir),
    templates: () => templateList(deps, F.templatesDir),
    template: (name) => templateDetail(deps, F.templatesDir, name),
  };
}
