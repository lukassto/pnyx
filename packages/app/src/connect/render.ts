// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { conn } from '../messages/connect';
import type { ConnectKey } from '../messages/connect';
import { AGENT_TABLE } from './agent-table';
import type { Outcome, PrintReason, ServerCheck } from './types';

const REASON: Record<PrintReason, ConnectKey> = {
  undocumented: 'reasonUndocumented',
  unverified: 'reasonUnverified',
  interactive: 'reasonInteractive',
};
const reasonOf = (id: string, remove: boolean): string => {
  const agent = AGENT_TABLE.find((a) => a.id === id);
  if (remove) return conn('removeByHand');
  const add = agent?.add;
  return conn(REASON[add !== undefined && typeof add !== 'function' ? add.print : 'undocumented']);
};

const planOf = (p: Outcome, width: number, remove: boolean): string[] => {
  const label = p.label.padEnd(width);
  if (p.file !== null)
    return p.status === 'failed'
      ? [conn('planWriteFailed', { label, detail: p.detail })]
      : p.status === 'already'
        ? [conn('planWriteCurrent', { label, file: p.file })]
        : [
            conn('planWrite', { label, file: p.file }),
            ...p.diff.map((line) => conn('planDiff', { line })),
          ];
  return [
    p.command === null
      ? conn('planPrint', { label, id: p.id, reason: reasonOf(p.id, remove) })
      : conn('planRun', { label, command: p.command }),
  ];
};

/** What init found and what it would run, shown before the question. */
export function planLines(
  plan: readonly Outcome[],
  missing: readonly string[],
  remove: boolean,
  notes: readonly string[] = [],
): string[] {
  const width = Math.max(0, ...plan.map((p) => p.label.length));
  return [
    ...missing.map((id) => conn('missing', { id })),
    ...(plan.length === 0
      ? missing.length === 0
        ? [conn('foundNone')]
        : []
      : [
          conn('foundHead', { count: `${plan.length} agent${plan.length === 1 ? '' : 's'}` }),
          ...plan.flatMap((p) => planOf(p, width, remove)),
          ...notes,
        ]),
  ];
}

/** The message for a failed server check, chosen by the step that failed. */
export const serverFailText = (check: ServerCheck, expected: number): string => {
  const keys: Record<string, ConnectKey> = {
    start: 'serverStart',
    initialize: 'serverInitialize',
    tools: 'serverTools',
    count: 'serverCount',
  };
  return conn(keys[check.detail] ?? 'serverStart', { tools: check.toolCount, expected });
};
