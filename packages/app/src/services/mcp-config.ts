// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { clientConfig, listClients } from '../clients/registry';
import { serverSpec } from '../clients/spec';
import type { Snippet } from '../clients/types';
import { fail, ok } from '@pnyx/core';
import { failWith, problem } from '../errors';
import type { Res } from '../errors';
import type { ServeDeps } from '../ports';

export interface McpConfigInput {
  readonly client: string;
  readonly version: string | undefined;
  readonly output: string | undefined;
  readonly remove: boolean;
  readonly yes: boolean;
}

export interface McpConfigOutput {
  readonly client: string;
  readonly label: string;
  readonly snippets: readonly Snippet[];
  readonly caveat: string;
  readonly file?: string;
  readonly removal?: readonly string[];
}

/** Files of agent clients that hold permissions or hooks. A server entry never goes in there. */
const PROTECTED = [
  /(^|\/)\.(claude|codex|gemini)\/(settings(\.local)?\.json|config\.toml)$/i,
  /(^|\/)hooks?(\/|\.)/i,
  /(^|\/)hooks?\.(json|ya?ml|toml)$/i,
];
export const isProtectedPath = (path: string): boolean =>
  PROTECTED.some((p) => p.test(path.replace(/\\/g, '/')));

const removalSteps = (client: string, where: string): string[] => [
  ...(client === 'claude-code' ? ['claude mcp remove pnyx'] : []),
  `Delete the "pnyx" entry from: ${where}`,
  'Restart the client. pnyx leaves nothing else behind, `pnyx doctor` lists leftovers.',
];

type Deps = Pick<ServeDeps, 'system' | 'terminal'>;

/**
 * Prints the config of one MCP client. With `output` it saves the first snippet to a new file after
 * the person confirmed the path on the terminal. It never overwrites, never creates folders and
 * never writes into settings or hook files of an agent.
 */
export async function mcpConfigService(
  deps: Deps,
  input: McpConfigInput,
): Promise<Res<McpConfigOutput>> {
  const config = clientConfig(input.client, serverSpec(input.version));
  if (config === undefined)
    return failWith('E_CLI_MCP_CONFIG_UNKNOWN_CLIENT', {
      client: input.client,
      known: listClients()
        .map((c) => c.id)
        .join(', '),
    });
  const base = {
    client: config.id,
    label: config.label,
    snippets: config.snippets,
    caveat: config.caveat,
  };
  const where = config.snippets[0]?.where ?? '';
  if (input.remove) return ok({ ...base, removal: removalSteps(config.id, where) });
  if (input.output === undefined) return ok(base);
  const path = input.output;
  const first = config.snippets[0];
  if (first === undefined || isProtectedPath(path))
    return failWith('E_CLI_MCP_CONFIG_PATH', {
      path,
      detail: 'this is a settings or hook file of an agent',
    });
  if (!input.yes) {
    if (!deps.system.interactive())
      return failWith('E_CLI_NEEDS_TERMINAL', { command: 'mcp config --output' });
    if (!(await deps.terminal.confirm(`Write the pnyx server for ${config.label} to ${path}?`)))
      return failWith('E_CLI_NOT_CONFIRMED');
  }
  const written = await deps.system.writeNew(path, `${first.text}\n`);
  return written === undefined
    ? ok({ ...base, file: path })
    : fail([problem('E_CLI_MCP_CONFIG_PATH', { path, detail: written })]);
}
