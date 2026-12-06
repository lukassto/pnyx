// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '@pnyx/core';
import { z } from 'zod';
import { TEXT } from '../messages/text';
import { FIELD_TEXT, TOOL_TEXT } from '../messages/tools';
import { guardOperations } from './apply-guards';
import { describe } from './limits';
import { outlineOf } from './outline';
import { dataNotice, deckArg, listProblems, outlineSchema, problemSchema } from './shared';
import { defineTool, done, failed } from './types';

const id = z.string().min(1).max(DEFAULTS.slide.maxIdLength);
const target = z.union([id, z.number().int().min(1)]);
const position = z.union([
  z.number().int().min(1),
  z.object({ after: target }),
  z.object({ before: target }),
]);
const fields = z.record(z.string(), z.unknown());

/** Operations are strict: a key that belongs to no operation is an error, never silently dropped. */
const operation = z.discriminatedUnion('op', [
  z.strictObject({
    op: z.literal('addSlide'),
    slide: fields.describe(FIELD_TEXT.slide),
    at: position.optional().describe(FIELD_TEXT.at),
  }),
  z.strictObject({
    op: z.literal('updateSlide'),
    target,
    patch: fields.describe(FIELD_TEXT.patch),
  }),
  z.strictObject({ op: z.literal('moveSlide'), target, to: position }),
  z.strictObject({ op: z.literal('removeSlide'), target }),
  z.strictObject({
    op: z.literal('setNotes'),
    target,
    notes: z
      .string()
      .max(DEFAULTS.slide.maxNotesLength)
      .describe('Speaker notes, a cue and not a script.'),
  }),
  z.strictObject({
    op: z.literal('setTheme'),
    theme: z.string().min(1).max(DEFAULTS.text.path),
  }),
  z.strictObject({
    op: z.literal('setMeta'),
    meta: fields.describe('Deck fields such as title, lang, duration.'),
  }),
]);

const input = z.strictObject({
  deck: deckArg,
  operations: z
    .array(operation)
    .min(1)
    .max(DEFAULTS.ops.maxOperations)
    .describe(FIELD_TEXT.operations),
  dryRun: z.boolean().default(false).describe(FIELD_TEXT.dryRun),
  confirmTrust: z.boolean().default(false).describe(FIELD_TEXT.confirmTrust),
  allowThemeChange: z.boolean().default(false).describe(FIELD_TEXT.allowThemeChange),
  detail: z.enum(['compact', 'full']).default('compact').describe(FIELD_TEXT.detail),
});

const output = z.object({
  file: z.string(),
  applied: z.boolean(),
  diff: z.array(z.object({ kind: z.string(), message: z.string() })),
  slideCount: z.number().int(),
  slides: z.array(outlineSchema.partial({ index: true, type: true, notesWords: true })),
  warnings: z.array(problemSchema),
  dataNotice,
});

export const deckApply = defineTool({
  name: 'deck_apply',
  title: TOOL_TEXT.deck_apply.title,
  description: describe(TOOL_TEXT.deck_apply.description),
  inputSchema: input,
  outputSchema: output,
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: false,
    openWorldHint: false,
  },
  async run({ services, options }, args) {
    const refused = guardOperations(args.operations, {
      allowThemeChange: args.allowThemeChange,
      maxTrust: options.maxTrust,
    });
    if (refused.length > 0) return failed(refused);
    const result = await services.apply({
      deck: args.deck,
      operations: args.operations,
      dryRun: args.dryRun,
      confirmTrust: args.confirmTrust,
    });
    if (!result.ok) return failed(result.error);
    const outline = outlineOf(result.value.deck);
    const slides =
      args.detail === 'full' ? outline : outline.map(({ id, title }) => ({ id, title }));
    return done(
      {
        file: result.value.file,
        applied: result.value.applied,
        diff: result.value.diff.map((d) => ({ kind: d.kind, message: d.message })),
        slideCount: outline.length,
        slides,
        warnings: listProblems(result.value.warnings).problems,
        dataNotice: TEXT.dataNotice,
      },
      `${result.value.applied ? 'Applied' : 'Dry run of'} ${result.value.diff.length} operations, ${outline.length} slides.`,
    );
  },
});
