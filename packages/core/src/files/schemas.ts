// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { z } from 'zod';
import { DEFAULTS } from '../config/defaults';
import { BatchSchema } from '../ops/schema';
import { LayoutDefSchema } from '../schema/layout-def';
import { TemplateSchema } from '../schema/template';
import { ThemeSchema } from '../schema/theme';

const MAX_MARKS = 500;
const id = z.string().min(1).max(DEFAULTS.slide.maxIdLength);
const unit = z.number().min(0).max(1);

const Mark = z.looseObject({
  id: z.string().max(64).optional(),
  n: z.number().int().min(0).max(9999).optional(),
  kind: z.enum(['pin', 'box', 'idea']),
  slideId: id.nullable().optional(),
  x: unit.optional(),
  y: unit.optional(),
  x2: unit.optional(),
  y2: unit.optional(),
  text: z.string().max(280).optional(),
  done: z.boolean().optional(),
  ref: z.string().max(80).optional(),
});

/** Marks a person set on the slides of one deck. */
export const MarksPayload = z.looseObject({
  deck: z.string().max(64).optional(),
  title: z.string().max(DEFAULTS.text.title).optional(),
  marks: z.array(Mark).max(MAX_MARKS),
});

/** The running dev or serve server of this folder. Holds a token, so the file is private. */
export const SessionPayload = z.strictObject({
  port: z.number().int().min(1).max(65_535),
  token: z.string().min(1).max(256),
  pid: z.number().int().min(0),
  lan: z.boolean(),
});

const hexColour = z.string().regex(/^#[0-9a-fA-F]{6}$/);

/** The look settings of the speaker page, see docs/reference/presenter-settings.md. Unknown keys and values are refused. */
const LookValues = z.strictObject({
  markColor: z
    .union([z.enum(['magenta', 'red', 'orange', 'green', 'blue', 'white']), hexColour])
    .optional(),
  boxWidth: z.enum(['thin', 'normal', 'bold']).optional(),
  pointerStyle: z.enum(['arrow', 'dot', 'ring', 'cross']).optional(),
  pointerTone: z.enum(['black', 'white', 'magenta', 'accent']).optional(),
  pointerSize: z.enum(['small', 'medium', 'large', 'xl']).optional(),
  pointerFade: z.enum(['1', '2', '5', 'never']).optional(),
});

/** Presenter settings exported from the browser. */
export const SettingsPayload = z.strictObject({
  profile: z.enum(['laptop', 'projector', 'custom']).optional(),
  values: LookValues,
});

/** An operations batch for `pnyx apply`. */
export const BatchPayload = BatchSchema;

/** The design kinds reuse the schemas of the data they hold, so a header-less value validates the same. */
export const ThemePayload = ThemeSchema;
export const TemplatePayload = TemplateSchema;
export const LayoutPayload = LayoutDefSchema;
