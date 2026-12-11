// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { fail, ok } from '@pnyx/core';
import type { Problem, Res } from '../errors';
import { hasProblemErrors, isMissingTool } from '../errors';
import type { ServiceDeps } from '../ports';
import { buildCore } from './build-core';
import { relaxForFreeMode } from './trust';
import type { BuildRequest } from './build-core';

export interface LintOutput {
  readonly problems: readonly Problem[];
  readonly browserLint: boolean;
}

/**
 * Deck checks of core and the renderer, plus the browser lint when `@pnyx/lint` and a browser are
 * present. Without them the result says `browserLint: false` and carries a warning, not an error.
 * The deck is rendered in memory: lint writes nothing, neither the deck nor a build folder.
 */
export async function lintService(
  deps: ServiceDeps,
  input: Omit<BuildRequest, 'singleFile'>,
): Promise<Res<LintOutput>> {
  const built = await buildCore(deps, { ...input, singleFile: false, write: false });
  if (!built.ok) return built;
  const lint = await deps.lint.run({
    rendered: built.value.rendered,
    assets: built.value.assetBytes,
    trust: built.value.trust === 'custom' ? 'custom' : 'strict',
  });
  const base = [...built.value.warnings];
  if (!lint.ok) {
    if (!lint.error.every(isMissingTool)) return fail([...base, ...lint.error]);
    const note = lint.error.map((p) => ({ ...p, severity: 'warning' as const }));
    return ok({ problems: [...base, ...note], browserLint: false });
  }
  const problems = [...base, ...relaxForFreeMode(lint.value.findings, built.value.free)];
  return hasProblemErrors(problems) ? fail(problems) : ok({ problems, browserLint: true });
}
