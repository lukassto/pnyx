// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import { join, lintService, loadDeck } from '@pnyx/app';
import type { LintOutput, Res, ServiceDeps } from '@pnyx/app';

interface LintDeckInput {
  readonly deck: string | undefined;
  /** Folder below the deck folder where the lint builds the pages. */
  readonly outputDir: string;
}

/**
 * The lint as a report, the shape of the `deck_lint` tool: findings come back as a value, errors included, so a caller can list them
 * all. Only a deck that cannot be read at all is an error value.
 */
export async function lintReport(
  deps: ServiceDeps,
  input: LintDeckInput,
): Promise<Res<LintOutput>> {
  const loaded = await loadDeck(deps, input.deck);
  if (!loaded.ok) return loaded;
  const linted = await lintService(deps, {
    deck: input.deck,
    output: join(loaded.value.dir, input.outputDir),
  });
  if (linted.ok) return linted;
  if (linted.error.every((p) => p.code.startsWith('E_FS_'))) return linted;
  return ok({
    problems: linted.error,
    browserLint: linted.error.some((p) => p.code.startsWith('E_LINT_')),
  });
}
