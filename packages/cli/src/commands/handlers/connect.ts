// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import type { ConnectOutput, ExtrasOutput, Res } from '@pnyx/app';
import {
  connectService,
  failWith,
  initExtrasService,
  planLines,
  refuseInAgentSession,
} from '@pnyx/app';
import type { ExtraMode } from '@pnyx/app';
import { checkMarks, extraLines, reloadLines, resultLines } from '../../connect/result-lines';
import { CLI_DEFAULTS } from '../../config/defaults';
import { term } from '../../messages/term';
import type { CommandContext, Handler } from '../types';

/** `--skill` installs, `--no-skill` does not, neither asks. Both together are a usage error. */
function skillMode(ctx: CommandContext): Res<ExtraMode> {
  const [yes, no] = [ctx.flag('skill'), ctx.flag('no-skill')];
  if (yes && no)
    return failWith('E_CLI_USAGE_BAD_VALUE', {
      value: '--skill --no-skill',
      option: '--skill',
      expected: 'Use only one of --skill and --no-skill.',
    });
  return ok(yes ? 'yes' : no ? 'no' : 'ask');
}

/** Whether anything that init did or checked failed, so the exit code is 1. */
function didFail(v: ConnectOutput, more: ExtrasOutput | undefined): boolean {
  return (
    v.missing.length > 0 ||
    v.outcomes.some((o) => o.status === 'failed') ||
    v.server?.ok === false ||
    v.registeredCommand?.check?.ok === false ||
    v.registered.some((r) => r.registered === 'no') ||
    more?.skill.some((s) => s.status === 'failed') === true ||
    more?.browser?.status === 'failed'
  );
}

/** The steps after the agents: the skill and the browser. A dry run and a removal have none. */
function runExtras(
  ctx: CommandContext,
  v: ConnectOutput,
  skill: ExtraMode,
): Promise<Res<ExtrasOutput>> | undefined {
  if (ctx.flag('dry-run') || ctx.flag('remove')) return undefined;
  return initExtrasService(ctx.deps, {
    agents: v.plan.map((p) => ({ id: p.id, label: p.label })),
    skill,
    browser: ctx.flag('with-browser') ? 'yes' : 'ask',
    version: ctx.version,
    yes: ctx.flag('yes'),
  });
}

/** `pnyx init`: connects the agents on this machine, once. Dry runs only print. */
export const init: Handler = async (ctx) => {
  const dryRun = ctx.flag('dry-run');
  const remove = ctx.flag('remove');
  const skill = skillMode(ctx);
  if (!skill.ok) return skill;
  if (!dryRun) {
    const guard = refuseInAgentSession((n) => ctx.deps.system.env(n), 'init');
    if (!guard.ok) return guard;
  }
  await ctx.banner(term('bannerInit'));
  const result = await connectService(ctx.deps, {
    agent: ctx.str('agent'),
    yes: ctx.flag('yes'),
    dryRun,
    remove,
    write: ctx.flag('write'),
    version: ctx.version,
    preface: (plan, missing, notes) => planLines(plan, missing, remove, notes).join('\n'),
  });
  if (!result.ok) return result;
  const v = result.value;
  const extras = await runExtras(ctx, v, skill.value);
  if (extras !== undefined && !extras.ok) return extras;
  const more = extras?.value;
  return ok({
    data: { ...v, skill: more?.skill ?? [], browser: more?.browser ?? null },
    lines: [
      ...(v.asked ? [] : planLines(v.plan, v.missing, remove, v.notes)),
      ...resultLines(v),
      ...checkMarks(v),
      ...(more === undefined ? [] : ['', ...extraLines(more.skill, more.browser)]),
      ...reloadLines(v),
    ],
    ...(didFail(v, more) ? { exit: CLI_DEFAULTS.exit.failure } : {}),
  });
};
