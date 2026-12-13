// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { applyOperations, fail, ok, parsePnyxFile, serializeDeck } from '@pnyx/core';
import type { Deck } from '@pnyx/core';
import { asProblems, problem } from '../errors';
import type { Problem, Res } from '../errors';
import type { ServiceDeps } from '../ports';
import { loadDeck } from './deck';
import type { LoadedDeck } from './deck';

export interface ApplyBatchInput {
  readonly batch: string;
  readonly deck: string | undefined;
  readonly dryRun: boolean;
  readonly confirmTrust: boolean;
  /** The batch as text, for a batch read from stdin. Then `batch` is only a name for messages. */
  readonly text?: string | undefined;
}

export interface ApplyBatchOutput {
  readonly file: string;
  readonly applied: boolean;
  readonly diff: readonly { kind: string; message: string }[];
  readonly warnings: readonly Problem[];
}

export interface ApplyOperationsInput {
  readonly deck: string | undefined;
  readonly operations: readonly unknown[];
  readonly dryRun: boolean;
  readonly confirmTrust: boolean;
}

export interface ApplyOperationsOutput extends ApplyBatchOutput {
  /** The deck after the operations, or as it would be after a dry run. */
  readonly deck: Deck;
}

/** Runs a batch on a loaded deck and writes the file unless it is a dry run or nothing changed. */
async function applyLoaded(
  deps: Pick<ServiceDeps, 'fs'>,
  loaded: LoadedDeck,
  batch: unknown,
  flags: { dryRun: boolean; confirmTrust: boolean },
): Promise<Res<ApplyOperationsOutput>> {
  const outcome = applyOperations(loaded.deck, batch, {
    dryRun: flags.dryRun,
    confirmTrust: flags.confirmTrust,
  });
  if (!outcome.ok) return fail(asProblems(outcome.error));
  if (outcome.value.applied) {
    const written = await deps.fs.writeText(loaded.file, serializeDeck(outcome.value.deck));
    if (!written.ok) return written;
  }
  return ok({
    file: loaded.file,
    applied: outcome.value.applied,
    diff: outcome.value.diff.map((d) => ({ kind: d.kind, message: d.message })),
    warnings: asProblems(outcome.value.warnings),
    deck: outcome.value.deck,
  });
}

/** Applies core operations to a deck file. Operations that raise trust need `confirmTrust`. */
export async function applyOperationsService(
  deps: Pick<ServiceDeps, 'fs'>,
  input: ApplyOperationsInput,
): Promise<Res<ApplyOperationsOutput>> {
  const loaded = await loadDeck(deps, input.deck);
  if (!loaded.ok) return loaded;
  return applyLoaded(deps, loaded.value, { operations: input.operations }, input);
}

/** Applies a batch of core operations to a deck file. A batch that raises trust needs `confirmTrust`. */
export async function applyBatchService(
  deps: Pick<ServiceDeps, 'fs'>,
  input: ApplyBatchInput,
): Promise<Res<ApplyBatchOutput>> {
  const loaded = await loadDeck(deps, input.deck);
  if (!loaded.ok) return loaded;
  const text = input.text === undefined ? await deps.fs.readText(input.batch) : ok(input.text);
  if (!text.ok) return text;
  let batch: unknown;
  try {
    batch = JSON.parse(text.value);
    // A .pnyx batch has a header. The operations are in the payload.
    if (input.batch.endsWith('.pnyx')) {
      const file = parsePnyxFile(text.value, undefined, input.batch);
      if (!file.ok) return fail(asProblems(file.error));
      if (file.value.kind !== 'batch')
        return fail([
          problem('E_CLI_BATCH_INVALID', {
            path: input.batch,
            detail: `the file is a ${file.value.kind} file`,
          }),
        ]);
      batch = file.value.payload;
    }
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return fail([problem('E_CLI_BATCH_INVALID', { path: input.batch, detail })]);
  }
  const applied = await applyLoaded(deps, loaded.value, batch, input);
  if (!applied.ok) return applied;
  const { file, applied: done, diff, warnings } = applied.value;
  return ok({ file, applied: done, diff, warnings });
}
