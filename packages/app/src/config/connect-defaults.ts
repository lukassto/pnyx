// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ENV_BROWSER_INSTALL, ENV_CONNECT, ENV_SKILL } from './generated';

/** `pnyx init`: connecting agents, and the check that follows. Times in ms. */
export const CONNECT_DEFAULTS = {
  /** An agent's own command may start Node tools or health checks, so the limits are generous. */
  addTimeoutMs: ENV_CONNECT.addTimeoutMs,
  listTimeoutMs: ENV_CONNECT.listTimeoutMs,
  /** The handshake against the registered command, which npx may have to fetch first. */
  registeredTimeoutMs: ENV_CONNECT.registeredTimeoutMs,
  browserInstallTimeoutMs: ENV_CONNECT.browserInstallTimeoutMs,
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
  /** The diff shown before a config file is written: unchanged lines around a change, the mark between hunks, and the size above which a change is shown whole. */
  diff: { context: 2, gap: '  ...', maxCells: 4_000_000 },
  /** Text of a failed `add` that means the server is registered already. */
  existsPattern: /already (exists|configured|registered)/i,
} as const;

/** The skill that `pnyx skill install` copies. */
export const SKILL_DEFAULTS = ENV_SKILL;

/** The browser peer that init installs on request. */
export const BROWSER_INSTALL = ENV_BROWSER_INSTALL;
