// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import { APP_DEFAULTS, failWith, refuseInAgentSession, skillInstallService } from '@pnyx/app';
import type { SkillScope } from '@pnyx/app';
import { cliFailWith } from '../../problems';
import { say } from '../common';
import type { CommandContext, Handler } from '../types';

/** Inside a pnyx project the skill goes into the project, elsewhere into the home folder. */
async function defaultScope(ctx: CommandContext): Promise<SkillScope> {
  const inProject =
    ctx.configFile !== undefined || (await ctx.deps.fs.exists(APP_DEFAULTS.files.deck));
  return inProject ? 'project' : 'user';
}

/** `pnyx skill install`: copies the skill that ships in this package into an agent's skill folder. */
export const skillInstallCmd: Handler = async (ctx) => {
  const agent = ctx.str('agent');
  if (agent === undefined)
    return cliFailWith('E_CLI_USAGE_MISSING_ARGUMENT', { name: '--agent', command: ctx.command });
  const raw = ctx.str('scope');
  if (raw !== undefined && raw !== 'user' && raw !== 'project')
    return failWith('E_CLI_USAGE_BAD_VALUE', {
      value: raw,
      option: '--scope',
      expected: 'Use user or project.',
    });
  const dryRun = ctx.flag('dry-run');
  if (!dryRun) {
    const guard = refuseInAgentSession((n) => ctx.deps.system.env(n), 'skill install');
    if (!guard.ok) return guard;
  }
  const result = await skillInstallService(ctx.deps, {
    agent,
    scope: raw ?? (await defaultScope(ctx)),
    force: ctx.flag('force'),
    dryRun,
    version: ctx.version,
  });
  if (!result.ok) return result;
  const v = result.value;
  const key =
    v.status === 'dry-run'
      ? 'skillDry'
      : v.status === 'current'
        ? 'skillCurrent'
        : v.status === 'updated'
          ? 'skillUpdated'
          : 'skillInstalled';
  return ok({
    data: { ...v },
    lines: [
      say(key, { label: v.label, path: v.path, count: v.fileCount }),
      ...(v.status === 'dry-run' ? [] : [say('skillReload', { label: v.label })]),
    ],
  });
};
