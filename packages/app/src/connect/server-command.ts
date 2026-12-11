// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { serverSpec } from '../clients/spec';
import type { ServerSpec } from '../clients/types';
import { APP_DEFAULTS } from '../config/defaults';
import type { AgentsPort } from '../ports';

const GLOBAL_BIN = 'pnyx';

type CommandSource = 'global' | 'npx' | 'mismatch';

/** The command the agents are given, and why. */
export interface ChosenCommand {
  readonly spec: ServerSpec;
  readonly source: CommandSource;
  /** What `pnyx --version` printed on PATH, for the mismatch note. */
  readonly found: string;
}

/**
 * The server command for the agents. When a `pnyx` on PATH reports this version, agents start
 * `pnyx mcp` directly, which needs no registry check at each start. Otherwise they start it with
 * `npx -y`. Only `--version` is run to find out.
 */
export async function chooseCommand(
  port: Pick<AgentsPort, 'has' | 'run'>,
  version: string,
): Promise<ChosenCommand> {
  if (!port.has(GLOBAL_BIN)) return { spec: serverSpec(), source: 'npx', found: '' };
  const result = await port.run([GLOBAL_BIN, '--version'], APP_DEFAULTS.connect.listTimeoutMs);
  const found = (result.code === 0 ? result.stdout : '').trim().split('\n')[0] ?? '';
  const same = new RegExp(`(^|[^\\d.])${version.replace(/\./g, '\\.')}($|[^\\d.])`).test(found);
  return same
    ? { spec: { name: GLOBAL_BIN, command: GLOBAL_BIN, args: ['mcp'] }, source: 'global', found }
    : { spec: serverSpec(), source: 'mismatch', found };
}
