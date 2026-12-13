// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { AgentsPort, RunResult, ServerSession } from '../ports';

export interface FakeAgents extends AgentsPort {
  /** Every command that was run, in order. */
  readonly calls: string[][];
  /** The commands that were started as a server, `[]` for this package's own. */
  readonly started: string[][];
  /** Messages sent to the fake server. */
  readonly sent: Record<string, unknown>[];
}

export interface FakeAgentsOptions {
  /** Executables that are "on PATH". */
  readonly installed?: readonly string[];
  /** The result of a command, by its words joined with spaces. Default: success with no output. */
  readonly reply?: (line: string) => Partial<RunResult>;
  /** The number of tools the fake server lists, or null for a server that cannot start. */
  readonly tools?: number | null;
  /** Answer initialize with nothing. */
  readonly silent?: boolean;
}

/** A machine with some agents installed and a fake pnyx MCP server. Nothing is started. */
export function fakeAgents(o: FakeAgentsOptions = {}): FakeAgents {
  const calls: string[][] = [];
  const sent: Record<string, unknown>[] = [];
  const started: string[][] = [];
  const tools = o.tools === undefined ? 8 : o.tools;
  return {
    calls,
    sent,
    started,
    has: (bin) => (o.installed ?? []).includes(bin),
    run(argv) {
      calls.push([...argv]);
      const r = o.reply?.(argv.join(' ')) ?? {};
      return Promise.resolve({ code: 0, stdout: '', stderr: '', timedOut: false, ...r });
    },
    startServer(command) {
      started.push([...(command ?? [])]);
      if (tools === null) return Promise.resolve(undefined);
      const session: ServerSession = {
        request(message) {
          sent.push({ ...message });
          if (o.silent === true) return Promise.resolve(undefined);
          return Promise.resolve(
            message.method === 'initialize'
              ? { jsonrpc: '2.0', id: message.id, result: { capabilities: {} } }
              : {
                  jsonrpc: '2.0',
                  id: message.id,
                  result: { tools: Array.from({ length: tools }, (_, i) => ({ name: `t${i}` })) },
                },
          );
        },
        notify: (message) => void sent.push({ ...message }),
        close: () => undefined,
      };
      return Promise.resolve(session);
    },
  };
}
