// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { checkServer } from '../../connect/check';
import { registration } from '../../connect/inspect';
import { detectAgents } from '../../connect/plan';
import { serverFailText } from '../../connect/render';
import type { AgentDef, Registered, ServerCheck } from '../../connect/types';
import { serverSpec } from '../../clients/spec';
import { APP_DEFAULTS } from '../../config/defaults';
import { conn } from '../../messages/connect';
import { bad, info, ok, warn } from './types';
import type { CheckDef, Ctx } from './types';

interface Inspection {
  readonly found: readonly AgentDef[];
  readonly registered: readonly { agent: AgentDef; state: Registered }[];
  readonly server: ServerCheck;
}

/** The three agent checks share one look at the machine: the lists and the handshake run once. */
const looked = new WeakMap<Ctx, Promise<Inspection>>();

function inspect(c: Ctx): Promise<Inspection> {
  let pending = looked.get(c);
  if (pending === undefined) {
    const { agents } = c.deps;
    const found = detectAgents(agents);
    pending = Promise.all([
      Promise.all(
        found.map(async (agent) => ({
          agent,
          state: await registration(agents, agent, serverSpec().name),
        })),
      ),
      checkServer(agents),
    ]).then(([registered, server]) => ({ found, registered, server }));
    looked.set(c, pending);
  }
  return pending;
}

const names = (list: readonly { label: string }[]): string => list.map((a) => a.label).join(', ');

export const AGENT_CHECKS: readonly CheckDef[] = [
  {
    id: 'agents.found',
    group: 'agents',
    summary:
      'Which coding agents are on PATH (the list of `pnyx init`). Only files are looked at, nothing is started.',
    results: 'info',
    run: async (c) => {
      const { found } = await inspect(c);
      return info(found.length === 0 ? conn('doctorNone') : names(found));
    },
  },
  {
    id: 'agents.connected',
    group: 'agents',
    summary:
      'Every found agent that has a list command (`mcp list`) names pnyx. Agents without one cannot be confirmed.',
    results: 'ok, warn',
    run: async (c) => {
      const { registered } = await inspect(c);
      const missing = registered.filter((r) => r.state === 'no').map((r) => r.agent);
      if (missing.length > 0)
        return warn(
          conn('doctorNotConnected', { labels: names(missing) }),
          conn('doctorNotConnectedFix'),
        );
      const yes = registered.filter((r) => r.state === 'yes').map((r) => r.agent);
      const unknown = registered.filter((r) => r.state === 'unknown').map((r) => r.agent);
      const shims = registered.filter((r) => r.state === 'shim').map((r) => r.agent);
      return ok(
        [
          yes.length > 0 ? conn('doctorConnected', { labels: names(yes) }) : '',
          unknown.length > 0 ? conn('doctorUnknown', { labels: names(unknown) }) : '',
          shims.length > 0 ? conn('doctorShim', { labels: names(shims) }) : '',
        ]
          .filter((t) => t !== '')
          .join('; '),
      );
    },
  },
  {
    id: 'agents.server',
    group: 'agents',
    summary:
      'The pnyx MCP server of this install starts, answers initialize and lists its eight tools. It runs locally and sends nothing anywhere.',
    results: 'ok, fail',
    run: async (c) => {
      const { server } = await inspect(c);
      return server.ok
        ? ok(`${server.toolCount} tools`)
        : bad(
            serverFailText(server, APP_DEFAULTS.connect.handshake.expectedTools),
            conn('serverFix').replace(/^fix: /, ''),
          );
    },
  },
];
