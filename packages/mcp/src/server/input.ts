// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { operationIssues } from '@pnyx/core';
import type { z } from 'zod';
import { problem } from '../errors';
import type { Problem } from '../errors';
import type { McpCode } from '../messages/errors';
import { MCP_MARK } from './mark';
import { formatProblem } from './result';

type Issue = z.core.$ZodIssue;

const fieldOf = (path: readonly PropertyKey[]): string =>
  path.reduce<string>(
    (text, key) =>
      typeof key === 'number'
        ? `${text}[${key}]`
        : text === ''
          ? String(key)
          : `${text}.${String(key)}`,
    '',
  );

/** Findings of the arguments: our own codes first, everything else through the core catalog. */
function inputProblems(
  issues: readonly Issue[],
  value: unknown,
  keys: readonly string[],
): Problem[] {
  const own: Problem[] = [];
  const rest: Issue[] = [];
  for (const issue of issues) {
    if (issue.code === 'custom' && issue.message.startsWith(MCP_MARK)) {
      const params = (issue as { params?: Record<string, string | number> }).params ?? {};
      own.push({
        ...problem(issue.message.slice(MCP_MARK.length) as McpCode, {
          field: fieldOf(issue.path),
          ...params,
        }),
        path: fieldOf(issue.path),
      });
    } else rest.push(issue);
  }
  return [...own, ...operationIssues(rest, value, { knownKeys: keys })];
}

/**
 * The same schema with a validator that reports through the catalog: `[CODE] message`, the path and
 * a fix, with no raw schema text. The JSON Schema that clients see is unchanged.
 */
export function friendlyInput<S extends z.ZodObject>(schema: S): S {
  const standard = schema['~standard'];
  const keys = Object.keys(schema.shape);
  const wrapped = {
    ...standard,
    validate: (value: unknown) => {
      const parsed = schema.safeParse(value);
      if (parsed.success) return { value: parsed.data };
      const text = inputProblems(parsed.error.issues, value, keys).map(formatProblem).join('\n');
      return { issues: [{ message: text }] };
    },
  };
  return Object.create(schema, { '~standard': { value: wrapped } }) as S;
}
