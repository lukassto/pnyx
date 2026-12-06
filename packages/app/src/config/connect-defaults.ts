// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ENV_CONNECT } from './generated';

/** `pnyx init`: connecting agents, and the check that follows. Times in ms. */
export const CONNECT_DEFAULTS = {
  /** An agent's own command may start Node tools or health checks, so the limits are generous. */
  addTimeoutMs: ENV_CONNECT.addTimeoutMs,
  listTimeoutMs: ENV_CONNECT.listTimeoutMs,
  removeTimeoutMs: ENV_CONNECT.removeTimeoutMs,
  /** Lines of an agent's error output shown when a command fails. */
  stderrLines: 4,
  /** The MCP handshake of the check: protocol revision, client name and the tools the server must list. */
  handshake: {
    timeoutMs: ENV_CONNECT.handshakeTimeoutMs,
    protocol: '2025-03-26',
    client: { name: 'pnyx-check', version: '1.0.0' },
    expectedTools: 8,
  },
  /** Text of a failed `add` that means the server is registered already. */
  existsPattern: /already (exists|configured|registered)/i,
} as const;
