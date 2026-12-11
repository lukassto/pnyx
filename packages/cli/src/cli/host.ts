// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { LogPort, PathApi, ServeDeps } from '@pnyx/app';
import type { HostTty } from '../term/term';
import type { WizardPorts } from '../wizard/node-ports';

export interface FoundConfig {
  readonly dir: string;
  readonly file: string;
  readonly text: string;
}

export interface LogOptions {
  readonly write: (text: string) => void;
  /** Whether stderr output is coloured by the environment and the terminal, before `--color` and `--no-color`. */
  readonly color: boolean;
  readonly quiet: boolean;
}

/** The service ports plus the terminal side that only the CLI has. */
export interface CliDeps extends ServeDeps {
  /** The terminal, clipboard and launcher behind `pnyx new`. Absent in tests: new then never prompts, launches or shows the banner. */
  readonly wizard?: WizardPorts | undefined;
}

/** Everything `run` needs from the process. `bin.ts` fills it in, tests pass fakes. */
export interface Host {
  readonly cwd: string;
  readonly version: string;
  readonly pathApi: PathApi;
  readonly color: boolean;
  readonly signal: AbortSignal;
  env(name: string): string | undefined;
  stdout(text: string): void;
  stderr(text: string): void;
  /** Raw bytes on stdout, for `-o -` of a PDF. */
  stdoutBytes(bytes: Uint8Array): void;
  /** Milliseconds, for `--verbose` and the run times. */
  now(): number;
  /** The terminal, for colour, spinners, links and keys. Absent: plain output, as in a pipe. */
  readonly tty?: HostTty | undefined;
  /** Whether the folder exists, for `--cwd`. */
  isDirectory(path: string): Promise<boolean>;
  /** Walks up from `start` to find the config file, or reads the given file. */
  findConfig(start: string, explicit?: string): Promise<FoundConfig | undefined>;
  createDeps(root: string, log: LogOptions): CliDeps & { readonly log: LogPort };
}
