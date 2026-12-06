// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { z } from 'zod';
import { mapZodIssues } from '../issues/from-zod';
import type { Issue } from '../issues/types';
import { EXTENDED_SLIDE_TYPES, SLIDE_TYPES } from '../schema/slide';
import { OP_NAMES } from './schema';
import { suggestOperationKey } from './unknown-key';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/**
 * Turns the zod issues of a batch into catalog issues. `root` is the value that was parsed: the
 * batch itself, or any object that holds `operations`, such as the arguments of an MCP tool.
 */
export function operationIssues(
  issues: readonly z.core.$ZodIssue[],
  root: unknown,
  options: { knownKeys?: readonly string[] } = {},
): Issue[] {
  const operations = isRecord(root) ? root.operations : undefined;
  return mapZodIssues(
    issues,
    {
      root,
      ...(options.knownKeys === undefined ? {} : { knownKeys: options.knownKeys }),
      slideTypes: [...SLIDE_TYPES, ...EXTENDED_SLIDE_TYPES],
      suggestKey: (path, key) => {
        if (path[0] !== 'operations' || path.length !== 2 || !Array.isArray(operations))
          return undefined;
        const op: unknown = operations[Number(path[1])];
        return suggestOperationKey(isRecord(op) ? op.op : undefined, key);
      },
    },
    OP_NAMES,
  );
}
