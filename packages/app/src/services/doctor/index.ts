// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import type { Res } from '../../errors';
import { AGENT_CHECKS } from './agent-checks';
import { ENV_CHECKS } from './env-checks';
import { PROJECT_CHECKS } from './project-checks';
import type { Check, CheckDef, Ctx } from './types';

export { nodeOk } from './env-checks';
export type { Check } from './types';

/** Every check, in the order the doctor runs them and the reference lists them. */
export const CHECKS: readonly CheckDef[] = [...ENV_CHECKS, ...PROJECT_CHECKS, ...AGENT_CHECKS];

export interface DoctorInput {
  readonly ctx: Ctx;
  /** Add the time each check took. */
  readonly timing: boolean;
}

/** Runs every check. A check that throws is a failure of that check, never of the doctor. */
export async function doctorService(
  input: DoctorInput,
): Promise<Res<{ checks: readonly Check[]; healthy: boolean }>> {
  const { ctx } = input;
  const checks: Check[] = [];
  for (const def of CHECKS) {
    const t0 = ctx.deps.clock.now();
    let result: Awaited<ReturnType<CheckDef['run']>>;
    try {
      result = await def.run(ctx);
    } catch (error) {
      result = { status: 'fail', detail: error instanceof Error ? error.message : String(error) };
    }
    checks.push({
      id: def.id,
      ...result,
      ...(input.timing ? { ms: ctx.deps.clock.now() - t0 } : {}),
    });
  }
  return ok({ checks, healthy: checks.every((c) => c.status !== 'fail') });
}
