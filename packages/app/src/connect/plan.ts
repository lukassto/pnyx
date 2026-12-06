// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { ServerSpec } from '../clients/types';
import type { AgentsPort } from '../ports';
import { AGENT_TABLE, findAgentDef } from './agent-table';
import type { AgentDef, Step } from './types';

/** The agents of the table whose executable is on PATH. Nothing is run. */
export const detectAgents = (port: Pick<AgentsPort, 'has'>): AgentDef[] =>
  AGENT_TABLE.filter((a) => port.has(a.bin));

export const resolveAgent = findAgentDef;

/** The step that connects: the agent's own add command, or the printed snippet. */
export function connectStep(agent: AgentDef, spec: ServerSpec): Step {
  return typeof agent.add === 'function'
    ? { agent, argv: agent.add(spec), print: null }
    : { agent, argv: null, print: agent.add.print };
}

/** The step that disconnects: the agent's own remove command, or by hand. */
export const removeStep = (agent: AgentDef, spec: ServerSpec): Step =>
  agent.remove === null
    ? { agent, argv: null, print: 'undocumented' }
    : { agent, argv: agent.remove(spec), print: null };

/** One line for display. Words with spaces or quotes are put in single quotes, only to read. */
export const commandLine = (argv: readonly string[]): string =>
  argv.map((w) => (/^[\w@%+=:,./-]+$/.test(w) ? w : `'${w.replace(/'/g, `'\\''`)}'`)).join(' ');
