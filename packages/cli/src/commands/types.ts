// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Settings } from '../config/schema';
import type { Problem, Res } from '@pnyx/app';
import type { CliDeps } from '../cli/host';
import type { Rich } from '../term/result';
import type { Term } from '../term/term';

export interface OptionDef {
  readonly name: string;
  readonly short?: string;
  readonly type: 'boolean' | 'string';
  readonly multiple?: boolean;
  /** Placeholder for the value in help, such as `dir`. */
  readonly value?: string;
  readonly summary: string;
  /** Environment variable that sets the same thing, shown in the docs. */
  readonly env?: string;
}

export interface ArgDef {
  readonly name: string;
  readonly required?: boolean;
  readonly summary: string;
}

/** One entry of the command table. Help and the CLI reference are generated from it. */
export interface CommandDef {
  /** One to two words, for example `export pdf`. */
  readonly name: string;
  readonly summary: string;
  readonly description?: string;
  readonly args: readonly ArgDef[];
  readonly options: readonly OptionDef[];
  readonly examples: readonly string[];
  /** What `--json` returns in `data`, in one line. */
  readonly json: string;
}

export interface Output {
  /** The value under `data` in `--json`. */
  readonly data: Record<string, unknown>;
  /** Human output on stdout, one line each. */
  readonly lines: readonly string[];
  readonly warnings?: readonly Problem[];
  /** Exit code when it is not 0, for a report that found something (doctor, update --check). */
  readonly exit?: number;
  /** The result for a terminal, shown instead of `lines` when stdout is one. */
  readonly rich?: Rich;
}

export interface ParsedArgs {
  readonly positionals: readonly string[];
  readonly values: Readonly<Record<string, string | boolean | (string | boolean)[] | undefined>>;
}

export interface CommandContext {
  /** Name of the command that runs, such as `export pdf`. */
  readonly command: string;
  readonly args: ParsedArgs;
  readonly settings: Settings;
  readonly deps: CliDeps;
  readonly json: boolean;
  readonly signal: AbortSignal;
  readonly cwd: string;
  /** The config file that was found, relative to the project root. */
  readonly configFile: string | undefined;
  readonly version: string;
  /** Whether output may use colour: a terminal, and neither --no-color nor NO_COLOR. */
  readonly color: boolean;
  /** Writes text or bytes to stdout at once, for `-o -`. */
  readonly writeStdout: (data: string | Uint8Array) => void;
  /** Shows output before a long-running command ends. */
  readonly announce: (output: Output) => void;
  /** The renderer of this run: what the terminal can do, the styles, the live region. */
  readonly term: Term;
  /** Prints the banner of this run, at most once, with `hint` as its third row. */
  banner(hint: string): Promise<void>;
  /** A user path as a root-relative path, or an error when it leaves the project. */
  rel(arg: string | undefined): Res<string | undefined>;
  flag(name: string): boolean;
  str(name: string): string | undefined;
  list(name: string): string[];
  arg(index: number): string | undefined;
  /** A required positional, which the parser has already checked. */
  req(index: number): string;
}

export type Handler = (ctx: CommandContext) => Promise<Res<Output>>;
