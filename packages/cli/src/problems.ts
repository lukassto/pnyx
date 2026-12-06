// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { fail } from '@pnyx/core';
import { makeProblem } from '@pnyx/app';
import type { Params, Problem, Res } from '@pnyx/app';
import { CLI_CATALOG } from './messages/catalog';
import type { CliCode } from './messages/catalog';

/** A problem by any code the binary can report, including the usage and config codes. */
export const cliProblem = (
  code: CliCode,
  params: Params = {},
  severity: Problem['severity'] = 'error',
  path = '',
): Problem => makeProblem(code, CLI_CATALOG[code], params, severity, path);

export const cliFailWith = (code: CliCode, params: Params = {}, path = ''): Res<never> =>
  fail([cliProblem(code, params, 'error', path)]);
