// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { z } from 'zod';
import { DEFAULTS } from '../config/defaults';
import { notesText } from '../schema/primitives';
import { themeRef } from '../schema/meta';
import { SlideSchema } from '../schema/slide';

/** A slide is addressed by its id or by its 1-based number. */
const target = z.union([
  z.string().min(1).max(DEFAULTS.slide.maxIdLength),
  z.number().int().min(1),
]);

/** A place in the deck: a 1-based position, or next to another slide. */
const position = z.union([
  z.number().int().min(1),
  z.strictObject({ after: target }),
  z.strictObject({ before: target }),
]);

const fields = z.record(z.string(), z.unknown());

/** One edit of a deck. The `op` field picks the shape. */
export const OperationSchema = z.discriminatedUnion('op', [
  z.strictObject({ op: z.literal('addSlide'), slide: SlideSchema, at: position.optional() }),
  z.strictObject({ op: z.literal('updateSlide'), target, patch: fields }),
  z.strictObject({ op: z.literal('moveSlide'), target, to: position }),
  z.strictObject({ op: z.literal('removeSlide'), target }),
  z.strictObject({
    op: z.literal('setNotes'),
    target,
    notes: notesText(DEFAULTS.slide.maxNotesLength),
  }),
  z.strictObject({ op: z.literal('setTheme'), theme: themeRef }),
  z.strictObject({ op: z.literal('setMeta'), meta: fields }),
]);

/** Keys each operation accepts, by operation name. Any other key is an error, never dropped. */
export const OP_KEYS: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  OperationSchema.options.map((option) => [option.shape.op.value, Object.keys(option.shape)]),
);

/** Operation names in a stable order, for messages. */
export const OP_NAMES: readonly string[] = Object.keys(OP_KEYS);

/** A batch is applied completely or not at all. */
export const BatchSchema = z.strictObject({
  operations: z.array(OperationSchema).min(1).max(DEFAULTS.ops.maxOperations),
  dryRun: z.boolean().optional(),
  /** Set only after the person who owns the deck agreed to a higher trust level. */
  confirmTrust: z.boolean().optional(),
});

/** An operation after validation. */
export type Operation = z.output<typeof OperationSchema>;
/** A batch of operations with its options. */
export type Batch = z.output<typeof BatchSchema>;
/** A slide addressed by its id or by its 1-based number. */
export type Target = z.output<typeof target>;
/** A place in the deck: a 1-based position, or next to another slide. */
export type Position = z.output<typeof position>;
