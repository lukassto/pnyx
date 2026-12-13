// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Res } from '@pnyx/app';
import type { CliDeps } from '../cli/host';
import type { Term } from '../term/term';
import type { FlagAnswers } from './flags';

export interface InitRunInput {
  readonly deps: CliDeps;
  /** Absolute working folder. */
  readonly cwd: string;
  readonly version: string;
  readonly answers: FlagAnswers;
  readonly flags: {
    readonly json: boolean;
    readonly quiet: boolean;
    readonly color: boolean;
    readonly yes: boolean;
    readonly noInput: boolean;
    readonly noBanner: boolean;
    readonly noLaunch: boolean;
    readonly eject: boolean;
    readonly force: boolean;
  };
  readonly template: string | undefined;
  readonly theme: string | undefined;
  readonly templatesDir: string;
  /** A folder of the working directory as a project-relative path, or an error when it leaves the project. */
  rel(dir: string): Res<string | undefined>;
  readonly signal: AbortSignal;
  /** The renderer of the run, for the style and the live region. */
  readonly term: Term;
  /** Prints the banner of the run, once. */
  banner(): Promise<void>;
}
