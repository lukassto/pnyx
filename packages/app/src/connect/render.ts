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

/** What init found and what it would run, shown before the question. */
export function planLines(
  plan: readonly Outcome[],
  missing: readonly string[],
  remove: boolean,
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
          ...plan.map((p) =>
            p.command === null
              ? conn('planPrint', {
                  label: p.label.padEnd(width),
                  id: p.id,
                  reason: reasonOf(p.id, remove),
                })
              : conn('planRun', { label: p.label.padEnd(width), command: p.command }),
          ),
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
