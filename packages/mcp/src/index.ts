// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Entry point `@pnyx/mcp`. `startServer` serves MCP over stdio, `createPnyxServer` is for tests and hosts.
export { startServer } from './main';
export { createPnyxServer } from './server/create';
export { createAppServices } from './services/app-services';
export { MCP_DEFAULTS } from './config/defaults';
export { MCP_MESSAGES } from './messages/errors';
export { TOOLS } from './tools/index';
export type { AnyTool } from './tools/index';
export type { DeckServices, ServerOptions } from './ports';
export type { Problem, Res } from './errors';
