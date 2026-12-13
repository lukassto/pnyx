// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Problem } from '@pnyx/app';
import type { Output } from '../commands/types';
import { problemLines, richLines } from '../term/result';
import type { Term } from '../term/term';
import { formatProblem, jsonFailure, jsonSuccess } from './output';

/** How the result of a run is written: JSON, indented JSON, and colour for the plain lines. */
export interface Format {
  readonly json: boolean;
  readonly pretty: boolean;
  readonly color: boolean;
}

const block = (lines: readonly string[]): string => `${lines.join('\n')}\n`;

/**
 * Errors of a failed run. `--json` prints the JSON document on stdout. A terminal gets one block
 * per problem. Anything else gets the plain lines, which scripts and tests read.
 */
export function printFailure(
  term: Term,
  command: string,
  fmt: Format,
  errors: readonly Problem[],
): void {
  const { host } = term;
  if (fmt.json) host.stdout(jsonFailure(command, errors, fmt.pretty));
  else if (term.caps.err.tty) host.stderr(block(problemLines(term.err, errors, true)));
  else host.stderr(block(errors.map((p) => formatProblem(p, fmt.color))));
}

/**
 * The output of a finished run. On a terminal the warnings come first and the result last, with
 * its run time, because the last line is the one people read. Without a terminal the plain lines
 * go to stdout and the warnings to stderr, exactly as scripts expect them.
 */
export function printSuccess(
  term: Term,
  command: string,
  fmt: Format,
  out: Output,
  ms: number,
): void {
  const { host } = term;
  if (fmt.json) {
    host.stdout(jsonSuccess(command, out, fmt.pretty));
    return;
  }
  const warnings = out.warnings ?? [];
  const rich = out.rich !== undefined && term.caps.out.tty ? out.rich : undefined;
  if (warnings.length > 0 && term.caps.err.tty) {
    host.stderr(block(problemLines(term.err, warnings, rich?.allWarnings === true)));
    if (rich !== undefined || out.lines.length > 0) host.stderr('\n');
  }
  if (rich !== undefined) host.stdout(block(richLines(term.out, rich, ms)));
  else if (out.lines.length > 0) host.stdout(block(out.lines));
  if (warnings.length > 0 && !term.caps.err.tty)
    host.stderr(block(warnings.map((p) => formatProblem(p, fmt.color))));
}
