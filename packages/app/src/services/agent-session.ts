// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_DEFAULTS } from '../config/defaults';
import { failWith } from '../errors';
import type { Res } from '../errors';
import { ok } from '@pnyx/core';

const A = APP_DEFAULTS.agent;

/**
 * The agent client whose marker is set in this environment, or undefined. This is a second line of
 * defence: the permission system of the client is the first. A process can unset a marker.
 */
export function agentSessionOf(env: (name: string) => string | undefined): string | undefined {
  for (const { client, names } of A.markers)
    for (const name of names) {
      const value = env(name);
      if (value !== undefined && value !== '' && value !== '0' && value !== 'false') return client;
    }
  return undefined;
}

/** Refuses a command that changes files outside the deck, when it runs in an agent session. */
export function refuseInAgentSession(
  env: (name: string) => string | undefined,
  command: string,
): Res<void> {
  const client = agentSessionOf(env);
  const allowed = env(A.allowEnv);
  if (client === undefined || (allowed !== undefined && allowed !== '' && allowed !== '0'))
    return ok(undefined);
  return failWith('E_CLI_AGENT_SESSION', { command, client, env: A.allowEnv });
}
