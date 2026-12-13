// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_DEFAULTS, conn, serverFailText } from '@pnyx/app';
import type { BrowserRun, ConnectKey, ConnectOutput, SkillRun, Status } from '@pnyx/app';

const STATUS: Record<Status, ConnectKey> = {
  connected: 'statusConnected',
  already: 'statusAlready',
  removed: 'statusRemoved',
  absent: 'statusAbsent',
  failed: 'statusFailed',
  printed: 'statusPrinted',
  shim: 'statusShim',
  written: 'statusWritten',
};

/** One line per agent after the run. */
export function resultLines(v: ConnectOutput): string[] {
  if (v.mode === 'dry-run') return ['', conn('dryRun')];
  const mark = (s: Status): string =>
    s === 'failed' ? 'x' : s === 'printed' || s === 'shim' ? '-' : '+';
  return [
    '',
    ...v.outcomes.map((o) =>
      conn('resultLine', {
        mark: mark(o.status),
        label: o.label,
        status: conn(
          o.status === 'written' && o.backup === null ? 'statusWrittenNew' : STATUS[o.status],
          { detail: o.detail, file: o.file ?? '', backup: o.backup ?? '' },
        ),
      }),
    ),
  ];
}

/** The pass or fail list of the automatic check, with a fix after each failure. */
export function checkMarks(v: ConnectOutput): string[] {
  if (v.server === null) return [];
  const expected = APP_DEFAULTS.connect.handshake.expectedTools;
  const server = v.server.ok
    ? [conn('serverOk', { tools: v.server.toolCount })]
    : [conn('serverFail', { detail: serverFailText(v.server, expected) }), conn('serverFix')];
  const reg = v.registeredCommand;
  const command =
    reg === null
      ? []
      : reg.check === null
        ? [conn('registeredSkip', { command: reg.command })]
        : reg.check.ok
          ? [conn('registeredOk', { command: reg.command, tools: reg.check.toolCount })]
          : [
              conn('registeredFail', {
                command: reg.command,
                detail: serverFailText(reg.check, expected),
              }),
              conn('registeredFix', { command: reg.command }),
            ];
  const registered = v.registered.flatMap((r) =>
    r.registered === 'yes'
      ? [conn('regYes', { label: r.label })]
      : r.registered === 'no'
        ? [conn('regNo', { label: r.label }), conn('regNoFix', { id: r.id })]
        : r.registered === 'shim'
          ? [conn('regShim', { label: r.label })]
          : [
              r.file === null
                ? conn('regUnknown', { label: r.label })
                : conn('regFile', { label: r.label, file: r.file }),
            ],
  );
  const unverified = v.registered.some(
    (r) => r.registered === 'unknown' || r.registered === 'shim',
  );
  return [
    '',
    conn('checkHead'),
    ...server,
    ...command,
    ...registered,
    ...(unverified ? [conn('notVerified')] : []),
  ];
}

/** What init did after the agents: the skill and the browser, one line each. */
export function extraLines(skill: readonly SkillRun[], browser: BrowserRun | null): string[] {
  const done = skill.filter((s) => s.status !== 'none');
  const lines = [
    ...skill.map((s) =>
      s.status === 'failed'
        ? conn('skillFailed', { label: s.label, detail: s.detail })
        : s.status === 'none'
          ? conn('skillNone', { label: s.label })
          : conn(s.status === 'current' ? 'skillCurrent' : 'skillDone', {
              label: s.label,
              path: s.path,
            }),
    ),
    ...(browser === null
      ? []
      : browser.status === 'installed' || browser.status === 'present'
        ? [conn('browserDone')]
        : browser.status === 'failed'
          ? [conn('browserFailed', { detail: browser.detail })]
          : browser.status === 'manual'
            ? [conn('browserManual')]
            : []),
  ];
  const installed = done.some((s) => s.status !== 'failed');
  return lines.length === 0 || !installed ? [...lines, conn('skillHint')] : lines;
}

/** The last lines: what makes each agent load the server that was just added. */
export function reloadLines(v: ConnectOutput): string[] {
  if (v.reload.length === 0) return [];
  return [
    '',
    conn('reloadHead'),
    ...v.reload.map((r) =>
      r.command === null
        ? conn('reloadNew', { label: r.label })
        : conn('reloadCommand', { label: r.label, command: r.command }),
    ),
  ];
}
