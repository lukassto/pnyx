// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_DEFAULTS } from '../config/defaults';
import type { AgentsPort } from '../ports';
import type { ServerCheck } from './types';

const H = APP_DEFAULTS.connect.handshake;

const toolsOf = (reply: unknown): number | undefined => {
  const tools = (reply as { result?: { tools?: unknown } } | undefined)?.result?.tools;
  return Array.isArray(tools) ? tools.length : undefined;
};

/**
 * Starts the MCP server of this package and speaks the first two requests every client sends:
 * initialize, then tools/list. No agent is involved and nothing leaves the machine.
 */
export async function checkServer(port: Pick<AgentsPort, 'startServer'>): Promise<ServerCheck> {
  const session = await port.startServer();
  if (session === undefined) return { ok: false, toolCount: 0, detail: 'start' };
  try {
    const init = await session.request(
      {
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: { protocolVersion: H.protocol, capabilities: {}, clientInfo: H.client },
      },
      H.timeoutMs,
    );
    if ((init as { result?: unknown } | undefined)?.result === undefined)
      return { ok: false, toolCount: 0, detail: 'initialize' };
    session.notify({ jsonrpc: '2.0', method: 'notifications/initialized' });
    const list = await session.request(
      { jsonrpc: '2.0', id: 2, method: 'tools/list' },
      H.timeoutMs,
    );
    const tools = toolsOf(list);
    if (tools === undefined) return { ok: false, toolCount: 0, detail: 'tools' };
    return tools === H.expectedTools
      ? { ok: true, toolCount: tools, detail: '' }
      : { ok: false, toolCount: tools, detail: 'count' };
  } finally {
    session.close();
  }
}
