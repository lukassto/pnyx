// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { fail } from '@pnyx/core';
import type { Issue, Result } from '@pnyx/core';
import { APP_CATALOG } from './messages/catalog';
import type { AppCode, MessageEntry } from './messages/catalog';
import { fill } from './messages/fill';
import type { Params } from './messages/fill';

/** An issue of the CLI or of a lower package. Same shape as a core `Issue`, with an open code. */
export interface Problem {
  severity: 'error' | 'warning';
  code: string;
  message: string;
  fix?: string;
  slide?: number;
  path: string;
  line?: number;
  /** Source file, set by the CLI when the problem comes from a file. */
  file?: string;
}

/** Result of every service call. The error side is a list, so one run can report several problems. */
export type Res<T> = Result<T, readonly Problem[]>;

/** Builds a problem from a catalog entry: the message and the fix with their placeholders filled. */
export function makeProblem(
  code: string,
  entry: MessageEntry,
  params: Params = {},
  severity: Problem['severity'] = 'error',
  path = '',
): Problem {
  const out: Problem = { severity, code, message: fill(entry.message, params), path };
  if (entry.fix !== undefined) out.fix = fill(entry.fix, params);
  return out;
}

/** A problem of the service layer, by its catalog code. */
export const problem = (
  code: AppCode,
  params: Params = {},
  severity: Problem['severity'] = 'error',
  path = '',
): Problem => makeProblem(code, APP_CATALOG[code], params, severity, path);

/** A failed result with one error problem for the catalog code. */
export const failWith = (code: AppCode, params: Params = {}, path = ''): Res<never> =>
  fail([problem(code, params, 'error', path)]);

export const asProblems = (issues: readonly Issue[]): readonly Problem[] => issues;

/**
 * Drops a problem that repeats an earlier one: the same code, slide, path and message. The deck
 * check and the render both report what the sanitizer removed, and the first report is kept
 * because it carries the file.
 */
export function dedupeProblems(list: readonly Problem[]): Problem[] {
  const seen = new Set<string>();
  return list.filter((p) => {
    const key = [p.code, p.severity, p.slide ?? '', p.path, p.message].join('\u0000');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export const hasProblemErrors = (list: readonly Problem[]): boolean =>
  list.some((p) => p.severity === 'error');

/** A tool that is not installed or cannot start. Callers treat it as a skipped step, not a failure. */
export const isMissingTool = (p: Problem): boolean =>
  p.code.startsWith('E_CLI_DEP_') || p.code === 'E_LINT_BROWSER_UNAVAILABLE';
