// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS, ok } from '@pnyx/core';
import { cliFailWith } from '../../problems';
import { CLI_DEFAULTS } from '../../config/defaults';
import {
  doctorService,
  loadDeck,
  mcpConfigService,
  migrateService,
  refuseInAgentSession,
  scanProject,
  STDOUT_PATH,
  updateService,
} from '@pnyx/app';
import { completionScript, shellOf } from '../completion';
import type { MigrateMode } from '@pnyx/app';
import { richOf, say } from '../common';
import type { CommandContext, Handler } from '../types';

export const doctorCmd: Handler = async (ctx) => {
  const files = await scanProject(ctx.deps.fs, '.', ctx.deps.formats);
  const result = await doctorService({
    ctx: {
      deps: ctx.deps,
      version: ctx.version,
      configFile: ctx.configFile,
      files,
      watermark: ctx.settings.watermark,
      lan: ctx.settings.lan,
      output: ctx.settings.output,
    },
    timing: ctx.flag('timing'),
  });
  if (!result.ok) return result;
  const checks = [...result.value.checks];
  if (ctx.flag('update-check')) {
    const update = await updateService(ctx.deps, { version: ctx.version, changelog: false });
    checks.push(
      !update.ok
        ? { id: 'update', status: 'info', detail: update.error[0]?.message ?? '' }
        : update.value.newer
          ? {
              id: 'update',
              status: 'info',
              detail: `${update.value.latest} is available, run "pnyx update"`,
            }
          : { id: 'update', status: 'ok', detail: update.value.latest },
    );
  }
  const healthy = checks.every((c) => c.status !== 'fail');
  const shown = ctx.flag('all')
    ? checks
    : checks.filter((c) => c.status === 'warn' || c.status === 'fail' || c.id === 'update');
  const passed = checks.filter((c) => c.status === 'ok' || c.status === 'info').length;
  return ok({
    data: { checks, healthy },
    lines: [
      ...shown.flatMap((c) => [
        `${c.status.padEnd(4)}  ${c.id}${c.detail === '' ? '' : `  ${c.detail}`}${c.ms === undefined ? '' : `  (${c.ms} ms)`}`,
        ...(c.fix !== undefined && (c.status === 'warn' || c.status === 'fail')
          ? [`        fix: ${c.fix}`]
          : []),
      ]),
      ...(ctx.flag('all') ? [] : [say('doctorPassed', { count: passed })]),
      say(healthy ? 'doctorHealthy' : 'doctorBroken'),
    ],
    rich: richOf(
      `${say('doctorPassed', { count: passed })} ${say(healthy ? 'doctorHealthy' : 'doctorBroken')}`,
      {
        status: healthy ? 'ok' : 'fail',
        checks: shown.map((c) => ({
          status:
            c.status === 'fail'
              ? 'fail'
              : c.status === 'warn'
                ? 'warn'
                : c.status === 'ok'
                  ? 'ok'
                  : 'info',
          label: c.id,
          detail: `${c.detail}${c.ms === undefined ? '' : `  (${c.ms} ms)`}`,
          fix:
            c.fix !== undefined && (c.status === 'warn' || c.status === 'fail') ? c.fix : undefined,
        })),
      },
    ),
    ...(healthy ? {} : { exit: CLI_DEFAULTS.exit.failure }),
  });
};

export const mcpCmd: Handler = async (ctx) => {
  const result = await ctx.deps.mcp.start();
  return result.ok ? ok({ data: { started: true }, lines: [] }) : result;
};

export const mcpConfigCmd: Handler = async (ctx) => {
  const output = ctx.str('output');
  if (output === STDOUT_PATH)
    return cliFailWith('E_CLI_USAGE_STDOUT_UNSUPPORTED', { command: ctx.command });
  if (output !== undefined) {
    const guard = refuseInAgentSession((n) => ctx.deps.system.env(n), 'mcp config --output');
    if (!guard.ok) return guard;
  }
  const result = await mcpConfigService(ctx.deps, {
    client: ctx.req(0),
    version: ctx.str('pin'),
    output,
    remove: ctx.flag('remove'),
    yes: ctx.flag('yes'),
  });
  if (!result.ok) return result;
  const v = result.value;
  return ok({
    data: { ...v },
    lines: [
      ...(v.removal ??
        v.snippets.flatMap((s) => [
          say('mcpWhere', { label: s.label, where: s.where }),
          s.text,
          '',
        ])),
      ...(v.file === undefined ? [] : [say('mcpWritten', { client: v.label, path: v.file })]),
    ],
  });
};

/** The values behind `completion --list`: slide ids come from the deck of the folder, silently empty without one. */
async function completionValues(ctx: CommandContext, kind: string): Promise<string[]> {
  if (kind === 'themes') return [...DEFAULTS.theme.builtIn];
  if (kind !== 'slides') return [];
  const loaded = await loadDeck(ctx.deps, undefined);
  return loaded.ok ? loaded.value.deck.slides.map((s) => s.id as string) : [];
}

export const completionCmd: Handler = async (ctx) => {
  const list = ctx.str('list');
  if (list !== undefined) {
    const values = await completionValues(ctx, list);
    return ok({ data: { list, values }, lines: values });
  }
  const shell = ctx.arg(0) ?? shellOf(ctx.deps.system.env('SHELL'));
  const script = completionScript(shell);
  return script.ok
    ? ok({ data: { shell, script: script.value }, lines: [script.value.trimEnd()] })
    : script;
};

export const updateCmd: Handler = async (ctx) => {
  const check = ctx.flag('check');
  if (!check) {
    const guard = refuseInAgentSession((n) => ctx.deps.system.env(n), 'update');
    if (!guard.ok) return guard;
  }
  const result = await updateService(ctx.deps, {
    version: ctx.version,
    changelog: ctx.flag('changelog'),
  });
  if (!result.ok) return result;
  const v = result.value;
  const lines = check
    ? [
        say(v.newer ? 'updateCheckNewer' : 'updateCurrent', {
          latest: v.latest,
          installed: v.installed,
        }),
      ]
    : v.newer
      ? [
          say('updateNewer', {
            latest: v.latest,
            installed: v.installed,
            method: v.install.method,
          }),
          ...v.changelog.flatMap((s) => [
            `## ${s.version}${s.security ? say('updateChangelogSecurity') : ''}`,
            ...s.lines.slice(0, 12),
          ]),
          say('updateCommandsHead'),
          ...v.commands.map((c) => `  ${c}`),
        ]
      : [say('updateCurrent', { installed: v.installed })];
  return ok({
    data: { ...v },
    lines,
  });
};

const MODES: readonly [string, MigrateMode][] = [
  ['write', 'write'],
  ['dry-run', 'dry-run'],
];

export const migrateCmd: Handler = async (ctx) => {
  const mode: MigrateMode = MODES.find(([flag]) => ctx.flag(flag))?.[1] ?? 'check';
  if (mode === 'write') {
    const guard = refuseInAgentSession((n) => ctx.deps.system.env(n), 'migrate --write');
    if (!guard.ok) return guard;
  }
  const rel = ctx.rel(ctx.arg(0));
  if (!rel.ok) return rel;
  const result = await migrateService(ctx.deps, {
    mode,
    paths: rel.value === undefined ? [] : [rel.value],
    yes: ctx.flag('yes'),
  });
  if (!result.ok) return result;
  const v = result.value;
  const lines = v.items.flatMap((i) => [
    say('migrateFile', { file: i.file, format: i.format, from: i.from, to: i.to }),
    ...(mode === 'dry-run' ? i.diff.map((d) => `    ${d}`) : []),
    ...(i.backup === undefined ? [] : [say('migrateBackup', { backup: i.backup })]),
  ]);
  lines.push(
    v.items.length === 0
      ? say('migrateNothing', { count: v.checkedCount })
      : say(v.written ? 'migrateDone' : 'migrateDry', { count: v.items.length }),
  );
  return ok({ data: { ...v }, lines });
};
