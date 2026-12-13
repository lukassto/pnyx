// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import { failWith } from '@pnyx/app';
import { cliFailWith } from '../../problems';
import type { Res } from '@pnyx/app';
import { AGENTS } from '../../wizard/agents';
import { term } from '../../messages/term';
import { runInit } from '../../wizard/init-run';
import type { CommandContext, Handler } from '../types';

/** `--request`: the text itself, `@file` of the project, or `-` for stdin. */
async function requestOf(
  ctx: CommandContext,
  raw: string | undefined,
): Promise<Res<string | undefined>> {
  if (raw === undefined) return ok(undefined);
  if (raw === '-') return ok((await ctx.deps.system.readStdin()).trim());
  if (!raw.startsWith('@')) return ok(raw);
  const path = ctx.rel(raw.slice(1));
  if (!path.ok) return path;
  const text = await ctx.deps.fs.readText(path.value ?? raw.slice(1));
  return text.ok
    ? ok(text.value.trim())
    : cliFailWith('E_CLI_NEW_REQUEST_FILE', {
        path: raw.slice(1),
        detail: text.error[0]?.message ?? '',
      });
}

function agentOf(raw: string | undefined): Res<string | undefined> {
  if (raw === undefined) return ok(undefined);
  const known = AGENTS.flatMap((a) => [a.id, a.bin]);
  return known.includes(raw)
    ? ok(raw)
    : failWith('E_CLI_USAGE_BAD_VALUE', {
        value: raw,
        option: '--agent',
        expected: `Use one of: ${[...new Set(known)].join(', ')}.`,
      });
}

export const newDeck: Handler = async (ctx) => {
  const request = await requestOf(ctx, ctx.str('request'));
  if (!request.ok) return request;
  const agent = agentOf(ctx.str('agent'));
  if (!agent.ok) return agent;
  const dirArg = ctx.arg(0);
  // The wizard works with folders relative to the working folder, the services with project paths.
  return runInit({
    deps: ctx.deps,
    cwd: ctx.cwd,
    version: ctx.version,
    answers: {
      title: ctx.str('title'),
      request: request.value,
      look: ctx.str('look'),
      agent: agent.value,
      dir: dirArg,
    },
    flags: {
      json: ctx.json,
      quiet: ctx.flag('quiet'),
      color: ctx.color,
      yes: ctx.flag('yes'),
      noInput: ctx.flag('no-input'),
      noBanner: ctx.flag('no-banner'),
      noLaunch: ctx.flag('no-launch'),
      eject: ctx.flag('eject'),
      force: ctx.flag('force'),
    },
    template: ctx.str('template'),
    theme: ctx.str('theme'),
    templatesDir: ctx.settings.templatesDir,
    rel: (dir) => ctx.rel(dir),
    signal: ctx.signal,
    term: ctx.term,
    banner: () => ctx.banner(term('bannerNew')),
  });
};
