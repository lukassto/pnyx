// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { entry } from '../clients/spec';
import type { ServerSpec } from '../clients/types';

type ConfigFormat = 'json' | 'yaml' | 'toml';

/**
 * The file of one agent that holds its MCP servers, as the snippet of `pnyx mcp config <id>` names
 * it. Only the user-level file is a target, so one run edits nothing inside a project.
 */
export interface ConfigTarget {
  /** The id of the agent table. */
  readonly agent: string;
  readonly format: ConfigFormat;
  /** Below the home folder, with `/` as separator. */
  readonly file: string;
  /** The keys that lead to the table of servers, such as `mcpServers`. */
  readonly path: readonly string[];
  /** The entry of the server, in the shape this agent reads. */
  readonly value: (spec: ServerSpec) => Readonly<Record<string, unknown>>;
}

const plain = (spec: ServerSpec): Record<string, unknown> => ({ ...entry(spec) });
const commandArgs = (spec: ServerSpec): Record<string, unknown> => ({
  command: spec.command,
  args: [...spec.args],
});

/**
 * Agents whose config file shape and path are documented in the client table. OpenCode is left out
 * because its shape differs between versions and its file belongs to a project.
 */
export const CONFIG_TARGETS: readonly ConfigTarget[] = [
  {
    agent: 'codex',
    format: 'toml',
    file: '.codex/config.toml',
    path: ['mcp_servers'],
    value: plain,
  },
  {
    agent: 'gemini',
    format: 'json',
    file: '.gemini/settings.json',
    path: ['mcpServers'],
    value: plain,
  },
  {
    agent: 'hermes',
    format: 'yaml',
    file: '.hermes/config.yaml',
    path: ['mcp_servers'],
    value: commandArgs,
  },
  { agent: 'cursor', format: 'json', file: '.cursor/mcp.json', path: ['mcpServers'], value: plain },
  {
    agent: 'qwen',
    format: 'json',
    file: '.qwen/settings.json',
    path: ['mcpServers'],
    value: plain,
  },
];

/** The config file target of an agent, or undefined when it has none. */
export const targetOf = (agent: string): ConfigTarget | undefined =>
  CONFIG_TARGETS.find((t) => t.agent === agent);
