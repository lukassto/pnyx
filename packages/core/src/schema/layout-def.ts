// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { z } from 'zod';
import { DEFAULTS } from '../config/defaults';
import { plain, slug } from './primitives';

const X = DEFAULTS.extend;
const fieldName = z.string().regex(/^[a-z][a-zA-Z0-9]{0,31}$/);

const FIELD_TYPES = ['text', 'markdown', 'list', 'items', 'image', 'icon'] as const;

/** One field a layout accepts. `items` are records, `fields` names their keys. */
const layoutFieldSchema = z.strictObject({
  type: z.enum(FIELD_TYPES),
  required: z.boolean().optional(),
  max: z.number().int().min(1).max(X.maxCustomText).optional(),
  maxItems: z.number().int().min(1).max(X.maxCustomItems).optional(),
  fields: z.array(fieldName).max(8).optional(),
});

/** `layouts/<name>/layout.pnyx`: the contract between a layout template and the slides that use it. */
export const LayoutDefSchema = z.strictObject({
  name: slug,
  title: plain(DEFAULTS.text.label).optional(),
  description: plain(DEFAULTS.text.note).optional(),
  fields: z.record(fieldName, layoutFieldSchema),
  /** Default animation preset for the layout's `data-anim` elements. */
  anim: slug.optional(),
});

/** `components/<name>.yaml`, optional: documents the props of a component. */
export const ComponentDefSchema = z.strictObject({
  name: slug,
  description: plain(DEFAULTS.text.note).optional(),
  props: z.record(fieldName, z.strictObject({ required: z.boolean().optional() })).optional(),
});

/** The contract of a layout. */
export type LayoutDef = z.output<typeof LayoutDefSchema>;
/** The documented props of a component. */
export type ComponentDef = z.output<typeof ComponentDefSchema>;
