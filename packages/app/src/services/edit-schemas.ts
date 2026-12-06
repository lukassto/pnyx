// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS, MarksPayload } from '@pnyx/core';
import { z } from 'zod';

const MAX_VALUE = 8000;
const id = z.string().min(1).max(DEFAULTS.slide.maxIdLength);
const hash = z.string().min(1).max(64).nullable();

/** The bodies the presenter page sends, see docs/reference/runtime-contract.md. */
export const EditBody = z.discriminatedUnion('field', [
  z.strictObject({
    slideId: id,
    field: z.literal('notes'),
    baseHash: hash,
    patch: z.strictObject({ text: z.string().max(MAX_VALUE) }),
  }),
  z.strictObject({
    slideId: id,
    field: z.literal('text'),
    baseHash: hash,
    patch: z.strictObject({
      before: z.string().min(1).max(MAX_VALUE),
      after: z.string().max(MAX_VALUE),
    }),
  }),
  z.strictObject({
    slideId: id,
    field: z.literal('new-slide'),
    baseHash: hash,
    patch: z.strictObject({ title: z.string().min(1).max(DEFAULTS.text.title) }),
  }),
]);

export const ReadQuery = z.strictObject({ slideId: id, field: z.literal('notes') });

/** The runtime posts the marks file as it exports it, with `v`. The server stores it as a `.pnyx` file. */
export const MarksBody = MarksPayload.extend({
  v: z.literal(1),
  pnyx: z.literal('marks').optional(),
});
