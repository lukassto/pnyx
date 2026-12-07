// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_DEFAULTS } from '../config/defaults';
import type { AgentsPort, RunResult } from '../ports';
import type { AgentDef, Registered } from './types';

const C = APP_DEFAULTS.connect;

/** Whether the output of a list command names the server as its own word, not as part of a path. */
function listsServer(result: RunResult, name: string): boolean {
  const word = new RegExp(
    `(^|[\\s:│|])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([\\s:│|]|$)`,
    'm',
  );
  return word.test(result.stdout) || word.test(result.stderr);
}

/** Asks the agent's own list command whether the server is registered. */
export async function registration(
  port: Pick<AgentsPort, 'run'>,
  agent: AgentDef,
  name: string,
): Promise<Registered> {
  if (agent.list === null) return 'unknown';
  const result = await port.run(agent.list, C.listTimeoutMs);
  if (result.shim === true) return 'shim';
  if (result.code !== 0) return 'unknown';
  return listsServer(result, name) ? 'yes' : 'no';
}

/** The first lines of an agent's error output, for a failure message. */
export const errorLines = (result: RunResult): string => {
  const text = (result.stderr.trim() === '' ? result.stdout : result.stderr).trim();
  const lines = text.split('\n').filter((l) => l.trim() !== '');
  const shown = lines.slice(0, C.stderrLines).join(' | ');
  return result.timedOut ? `timed out. ${shown}`.trim() : shown;
};
