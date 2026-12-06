// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Entry point `@pnyx/app/clients`: what the MCP server needs to document the client configs. The
// lookup helpers that only the services use stay in `registry.ts`.
export { clientConfig } from './registry';
export { CLIENT_META } from './meta';
export { serverSpec } from './spec';
export type { ClientConfig, Snippet } from './types';
