// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { makeProblem } from '@pnyx/app';
import type { Problem, Params } from '@pnyx/app';
import { MCP_MESSAGES } from './messages/errors';
import type { McpCode } from './messages/errors';

export type { Problem, Res } from '@pnyx/app';

/** A finding of the MCP layer, with its message and fix from the MCP catalog. */
export const problem = (code: McpCode, params: Params = {}, path = ''): Problem =>
  makeProblem(code, MCP_MESSAGES[code], params, 'error', path);

/** Deterministic order: slide, path, code, message. Findings without a slide come first. */
export function sortProblems(list: readonly Problem[]): Problem[] {
  return [...list].sort(
    (a, b) =>
      (a.slide ?? 0) - (b.slide ?? 0) ||
      a.path.localeCompare(b.path) ||
      a.code.localeCompare(b.code) ||
      a.message.localeCompare(b.message),
  );
}
