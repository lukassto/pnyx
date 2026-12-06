// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import { connectService, planLines, refuseInAgentSession } from '@pnyx/app';
import { checkMarks, resultLines } from '../../connect/result-lines';
import { CLI_DEFAULTS } from '../../config/defaults';
import { initBanner } from '../../wizard/banner-step';
import type { Handler } from '../types';

/** `pnyx init`: connects the agents on this machine, once. Dry runs only print. */
export const init: Handler = async (ctx) => {
  const dryRun = ctx.flag('dry-run');
  const remove = ctx.flag('remove');
  if (!dryRun) {
    const guard = refuseInAgentSession((n) => ctx.deps.system.env(n), 'init');
    if (!guard.ok) return guard;
  }
  await initBanner(ctx);
  const result = await connectService(ctx.deps, {
    agent: ctx.str('agent'),
    yes: ctx.flag('yes'),
    dryRun,
    remove,
    preface: (plan, missing) => planLines(plan, missing, remove).join('\n'),
  });
  if (!result.ok) return result;
  const v = result.value;
  const failed =
    v.outcomes.some((o) => o.status === 'failed') ||
    v.server?.ok === false ||
    v.registered.some((r) => r.registered === 'no');
  const missingRequested = v.missing.length > 0;
  return ok({
    data: { ...v },
    lines: [
      ...(v.asked ? [] : planLines(v.plan, v.missing, remove)),
      ...resultLines(v, remove),
      ...checkMarks(v),
    ],
    ...(failed || missingRequested ? { exit: CLI_DEFAULTS.exit.failure } : {}),
  });
};
