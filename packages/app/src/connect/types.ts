// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { ServerSpec } from '../clients/types';
import type { ConfigTarget } from './config-targets';

/** Why an agent has no add command that pnyx runs: it prints the snippet instead. */
export type PrintReason = 'undocumented' | 'unverified' | 'interactive';

export interface AgentDef {
  /** The id of the client table, so `pnyx mcp config <id>` prints its snippet. */
  readonly id: string;
  readonly label: string;
  /** The executable that tells the agent is installed. */
  readonly bin: string;
  /** Other names `--agent` accepts. */
  readonly aliases: readonly string[];
  /** The agent's own add command, or null with the reason it is only printed. */
  readonly add: ((spec: ServerSpec) => readonly string[]) | { readonly print: PrintReason };
  /** The agent's own list command, or null when it has none. */
  readonly list: readonly string[] | null;
  /** The agent's own remove command, or null when removal is by hand. */
  readonly remove: ((spec: ServerSpec) => readonly string[]) | null;
  /** Official page the commands were read on. */
  readonly source: string;
  /**
   * What to do in the agent so it sees a server that was just added: a command to run in the
   * running session, or null when it only reads its servers when a new session starts.
   */
  readonly reload: string | null;
}

export interface Step {
  readonly agent: AgentDef;
  /** The command that is run, or null when only the snippet is printed. */
  readonly argv: readonly string[] | null;
  readonly print: PrintReason | null;
  /** The config file that is edited instead of running a command, or null. */
  readonly write: ConfigTarget | null;
}

/** What happened to one agent. `printed` means only the snippet was shown. */
export type Status =
  'connected' | 'already' | 'removed' | 'absent' | 'failed' | 'printed' | 'shim' | 'written';

export interface Outcome {
  readonly id: string;
  readonly label: string;
  readonly status: Status;
  /** The command that ran or would run, as one line for display. */
  readonly command: string | null;
  /** The first lines of the agent's error output after a failure. */
  readonly detail: string;
  /** The config file that is or would be edited, as `~/...`, or null. */
  readonly file: string | null;
  /** The change to that file, as diff lines. */
  readonly diff: readonly string[];
  /** The copy of the file as it was, or null when there was none. */
  readonly backup: string | null;
}

/** `shim`: the list command is a Windows batch shim that pnyx does not start. */
export type Registered = 'yes' | 'no' | 'unknown' | 'shim';

export interface ServerCheck {
  readonly ok: boolean;
  readonly toolCount: number;
  /** Why it failed, empty when it passed. */
  readonly detail: string;
}
