// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { ServerSpec } from '../clients/types';
import type { AgentsPort } from '../ports';
import { AGENT_TABLE, findAgentDef } from './agent-table';
import { targetOf } from './config-targets';
import type { AgentDef, Step } from './types';

/** The agents of the table whose executable is on PATH. Nothing is run. */
export const detectAgents = (port: Pick<AgentsPort, 'has'>): AgentDef[] =>
  AGENT_TABLE.filter((a) => port.has(a.bin));

export const resolveAgent = findAgentDef;

/**
 * The step that connects: the agent's own add command, the printed snippet, or an edit of its
 * config file. The file is edited only when `write` allows it for this agent and it has a target.
 */
export function connectStep(
  agent: AgentDef,
  spec: ServerSpec,
  write: (agent: AgentDef) => boolean = () => false,
): Step {
  const target = targetOf(agent.id);
  if (target !== undefined && write(agent))
    return { agent, argv: null, print: null, write: target };
  return typeof agent.add === 'function'
    ? { agent, argv: agent.add(spec), print: null, write: null }
    : { agent, argv: null, print: agent.add.print, write: null };
}

/** The step that disconnects: the agent's own remove command, or by hand. */
export const removeStep = (agent: AgentDef, spec: ServerSpec): Step =>
  agent.remove === null
    ? { agent, argv: null, print: 'undocumented', write: null }
    : { agent, argv: agent.remove(spec), print: null, write: null };

/** One line for display. Words with spaces or quotes are put in single quotes, only to read. */
export const commandLine = (argv: readonly string[]): string =>
  argv.map((w) => (/^[\w@%+=:,./-]+$/.test(w) ? w : `'${w.replace(/'/g, `'\\''`)}'`)).join(' ');
