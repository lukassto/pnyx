// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Issue } from '../issues/types';
import { DEFAULTS } from '../config/defaults';
import { errorIssue } from '../issues/make';
import type { DIFF_KEYS } from '../messages/codes';
import { messageFor } from '../messages/format';
import type { Deck } from '../model/deck';
import { fail, ok } from '../result';
import type { Result } from '../result';
import { checkDeckInput } from '../validate/deck';
import { trustOf, trustRank } from '../validate/trust';
import { runOperation } from './handlers';
import { operationIssues } from './issues';
import type { DiffEntry } from './handlers';
import { BatchSchema } from './schema';
import type { Operation } from './schema';

/** A change with its message already rendered. */
export interface DiffSummary extends DiffEntry {
  message: string;
}

/** The result of a batch: the deck, whether it was applied, and what changed. */
export interface ApplyOutcome {
  /** The deck after the batch. With `dryRun` this is a preview and the input is untouched. */
  deck: Deck;
  applied: boolean;
  diff: DiffSummary[];
  warnings: Issue[];
}

const KEY_BY_KIND = {
  add: 'DIFF_ADD',
  update: 'DIFF_UPDATE',
  move: 'DIFF_MOVE',
  remove: 'DIFF_REMOVE',
  notes: 'DIFF_NOTES',
  theme: 'DIFF_THEME',
  meta: 'DIFF_META',
} as const satisfies Record<DiffEntry['kind'], (typeof DIFF_KEYS)[number]>;

/** The error for an invalid batch: too many operations, or the schema issues. */
function batchIssues(input: unknown, issues: Parameters<typeof operationIssues>[0]): Issue[] {
  const operations = (input as { operations?: unknown } | null)?.operations;
  if (Array.isArray(operations) && operations.length > DEFAULTS.ops.maxOperations)
    return [
      errorIssue(
        'E_OP_TOO_MANY',
        { count: operations.length, max: DEFAULTS.ops.maxOperations },
        { path: 'operations' },
      ),
    ];
  return operationIssues(issues, input);
}

/** Runs the operations in order and records one diff line for each. */
function runAll(
  deck: Deck,
  operations: readonly Operation[],
): Result<{ deck: Deck; diff: DiffSummary[] }> {
  let current = deck;
  const diff: DiffSummary[] = [];
  for (const [index, op] of operations.entries()) {
    const step = runOperation(current, op, index);
    if (!step.ok) return fail(step.error);
    current = step.value.deck;
    diff.push({
      ...step.value.diff,
      message: messageFor(KEY_BY_KIND[step.value.diff.kind], step.value.diff.params),
    });
  }
  return ok({ deck: current, diff });
}

/**
 * Applies a batch of operations atomically. The batch is validated first, then each operation
 * runs on an immutable copy, then the whole resulting deck is validated. Any failure returns every
 * issue found and the input deck stays as it was. `dryRun` returns the same outcome with `applied: false`.
 */
export function applyOperations(
  deck: Deck,
  input: unknown,
  options: { dryRun?: boolean; confirmTrust?: boolean } = {},
): Result<ApplyOutcome> {
  const batch = BatchSchema.safeParse(input);
  if (!batch.success) return fail(batchIssues(input, batch.error.issues));
  const ran = runAll(deck, batch.data.operations);
  if (!ran.ok) return fail(ran.error);
  const checked = checkDeckInput(ran.value.deck);
  if (!checked.ok) return fail(checked.error);
  const from = trustOf(deck);
  const to = trustOf(checked.value.deck);
  const confirmed = options.confirmTrust ?? batch.data.confirmTrust ?? false;
  if (trustRank(to) > trustRank(from) && !confirmed) {
    return fail([errorIssue('E_TRUST_CONFIRM_REQUIRED', { from, to }, { path: 'meta.trust' })]);
  }
  const dryRun = options.dryRun ?? batch.data.dryRun ?? false;
  return ok({
    deck: checked.value.deck,
    applied: !dryRun,
    diff: ran.value.diff,
    warnings: checked.value.warnings,
  });
}
