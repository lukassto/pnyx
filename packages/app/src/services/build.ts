// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { fail, ok } from '@pnyx/core';
import { APP_DEFAULTS } from '../config/defaults';
import { isMissingTool, problem } from '../errors';
import type { Problem, Res } from '../errors';
import type { ServiceDeps } from '../ports';
import { buildCore } from './build-core';
import { relaxForFreeMode } from './trust';
import type { BuildRequest, BuiltDeck } from './build-core';

export interface BuildInput extends BuildRequest {
  /** False skips the whole lint gate: the browser lint and the sample-text check. */
  readonly lint: boolean;
}

export interface BuildOutput extends BuiltDeck {
  readonly lint: 'passed' | 'unavailable' | 'off';
}

/** Deck checks that stop a build unless the lint gate is skipped. */
const GATED_CODES: readonly string[] = APP_DEFAULTS.gatedCodes;

/** A failed gate leaves no half-built folder behind. The project root itself is never removed. */
async function stop(
  deps: ServiceDeps,
  output: string,
  errors: readonly Problem[],
): Promise<Res<never>> {
  if (output !== '' && output !== '.' && output !== './') await deps.fs.remove(output);
  return fail(errors);
}

/**
 * Builds a deck and applies the lint gate. The gate runs the browser lint on the output. It is
 * `unavailable` with a warning when the lint package or a browser is missing, and `off` without the gate when `lint` is false.
 */
export async function buildService(
  deps: ServiceDeps,
  input: BuildInput,
): Promise<Res<BuildOutput>> {
  deps.log.step(`build ${input.deck ?? ''}`.trim());
  const built = await buildCore(deps, input);
  if (!built.ok) return built;
  if (!input.lint) return ok({ ...built.value, lint: 'off' });
  // Some deck checks block a build like lint errors do: text that is still a placeholder.
  const blocking = built.value.warnings.filter((p) => GATED_CODES.includes(p.code));
  if (blocking.length > 0)
    return stop(deps, input.output, [
      ...blocking.map((p) => ({ ...p, severity: 'error' as const })),
      problem('E_CLI_LINT_FAILED', { count: blocking.length }),
    ]);
  const lint = await deps.lint.run({
    rendered: built.value.rendered,
    assets: built.value.assetBytes,
    trust: built.value.trust === 'custom' ? 'custom' : 'strict',
  });
  if (!lint.ok) {
    if (!lint.error.every(isMissingTool)) return fail(lint.error);
    const warnings = lint.error.map((p) => ({ ...p, severity: 'warning' as const }));
    return ok({
      ...built.value,
      warnings: [...built.value.warnings, ...warnings],
      lint: 'unavailable',
    });
  }
  const findings = relaxForFreeMode(lint.value.findings, built.value.free);
  const errors = findings.filter((p) => p.severity === 'error').length;
  if (errors > 0)
    return stop(deps, input.output, [
      ...findings.filter((p) => p.severity === 'error'),
      problem('E_CLI_LINT_FAILED', { count: errors }),
    ]);
  return ok({ ...built.value, warnings: [...built.value.warnings, ...findings], lint: 'passed' });
}
