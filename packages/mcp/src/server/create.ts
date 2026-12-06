// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { McpServer } from '@modelcontextprotocol/server';
import { MCP_DEFAULTS } from '../config/defaults';
import type { DeckServices, ServerOptions } from '../ports';
import { registerPrompts } from '../prompts/register';
import { registerResources } from '../resources/register';
import { TEXT } from '../messages/text';
import { TOOLS } from '../tools/index';
import { friendlyInput } from './input';
import { runTool } from './result';

/**
 * Builds the server: tools, resources and prompts over the given services. It does not connect a
 * transport, so tests and the stdio entry point choose their own.
 */
export function createPnyxServer(services: DeckServices, options: ServerOptions): McpServer {
  const server = new McpServer(
    { name: MCP_DEFAULTS.server.name, title: MCP_DEFAULTS.server.title, version: options.version },
    { instructions: TEXT.instructions },
  );
  const ctx = { services, options };
  for (const tool of TOOLS) {
    server.registerTool(
      tool.name,
      {
        title: tool.title,
        description: tool.description,
        inputSchema: friendlyInput(tool.inputSchema),
        outputSchema: tool.outputSchema,
        annotations: tool.annotations,
      },
      (input: unknown) => runTool(tool, ctx, input),
    );
  }
  registerResources(server, services);
  registerPrompts(server);
  return server;
}
