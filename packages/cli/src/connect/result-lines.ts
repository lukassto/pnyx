// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_DEFAULTS, conn, serverFailText } from '@pnyx/app';
import type { ConnectKey, ConnectOutput, Status } from '@pnyx/app';

const STATUS: Record<Status, ConnectKey> = {
  connected: 'statusConnected',
  already: 'statusAlready',
  removed: 'statusRemoved',
  absent: 'statusAbsent',
  failed: 'statusFailed',
  printed: 'statusPrinted',
  shim: 'statusShim',
};

/** One line per agent after the run. */
export function resultLines(v: ConnectOutput, remove: boolean): string[] {
  if (v.mode === 'dry-run') return ['', conn('dryRun')];
  const mark = (s: Status): string =>
    s === 'failed' ? 'x' : s === 'printed' || s === 'shim' ? '-' : '+';
  return [
    '',
    ...v.outcomes.map((o) =>
      conn('resultLine', {
        mark: mark(o.status),
        label: o.label,
        status: conn(STATUS[o.status], { detail: o.detail }),
      }),
    ),
    ...(remove ? [] : ['', conn('skillHint')]),
  ];
}

/** The pass or fail list of the automatic check, with a fix after each failure. */
export function checkMarks(v: ConnectOutput): string[] {
  if (v.server === null) return [];
  const expected = APP_DEFAULTS.connect.handshake.expectedTools;
  const server = v.server.ok
    ? [conn('serverOk', { tools: v.server.toolCount })]
    : [conn('serverFail', { detail: serverFailText(v.server, expected) }), conn('serverFix')];
  const registered = v.registered.flatMap((r) =>
    r.registered === 'yes'
      ? [conn('regYes', { label: r.label })]
      : r.registered === 'no'
        ? [conn('regNo', { label: r.label }), conn('regNoFix', { id: r.id })]
        : r.registered === 'shim'
          ? [conn('regShim', { label: r.label })]
          : [conn('regUnknown', { label: r.label })],
  );
  return ['', conn('checkHead'), ...server, ...registered];
}
