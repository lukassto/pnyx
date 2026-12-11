// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { ServerSpec } from '../clients/types';
import { APP_DEFAULTS } from '../config/defaults';
import type { AgentsPort } from '../ports';
import { checkServer } from './check';
import { registration } from './inspect';
import { commandLine } from './plan';
import type { Outcome, Registered, ServerCheck, Step } from './types';

const C = APP_DEFAULTS.connect;

/** Whether an agent has the server after init, by its own list command or by the file written. */
export interface RegisteredAgent {
  readonly id: string;
  readonly label: string;
  readonly registered: Registered;
  /** The config file that holds the entry, when init wrote it. */
  readonly file: string | null;
}

/** The registered command and whether it was started. Null: it could not be started from here. */
export interface RegisteredCheck {
  readonly command: string;
  readonly check: ServerCheck | null;
}

export interface Checks {
  readonly server: ServerCheck;
  readonly registeredCommand: RegisteredCheck | null;
  readonly registered: readonly RegisteredAgent[];
}

const connected = (o: Outcome): boolean =>
  o.status === 'connected' || o.status === 'already' || o.status === 'written';

/**
 * The checks after connecting, in three separate levels. The server of this install starts and
 * lists its tools. The command that was registered, run as an agent would run it. And, for every
 * agent that has a list command, whether it shows the entry. Nothing here looks inside an agent.
 */
export async function runChecks(
  port: AgentsPort,
  steps: readonly Step[],
  outcomes: readonly Outcome[],
  spec: ServerSpec,
): Promise<Checks> {
  const server = await checkServer(port);
  const done = new Set(outcomes.filter(connected).map((o) => o.id));
  const command = [spec.command, ...spec.args];
  const registeredCommand: RegisteredCheck | null =
    done.size === 0
      ? null
      : {
          command: commandLine(command),
          check: port.has(spec.command)
            ? await checkServer(port, command, C.registeredTimeoutMs)
            : null,
        };
  const registered = await Promise.all(
    steps
      .filter((s) => done.has(s.agent.id))
      .map(async (s) => ({
        id: s.agent.id,
        label: s.agent.label,
        registered: await registration(port, s.agent, spec.name),
        file: outcomes.find((o) => o.id === s.agent.id)?.file ?? null,
      })),
  );
  return { server, registeredCommand, registered };
}
