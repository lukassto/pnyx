// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { z } from 'zod';
import { DEFAULTS } from '../config/defaults';
import { addCustom, localRef, plain, slug } from './primitives';
import { themeRef } from './meta';

const VARIABLE_KEY = /^[a-z][a-z0-9_]{0,31}$/;

const variableSchema = z.strictObject({
  key: z.string().regex(VARIABLE_KEY),
  label: plain(DEFAULTS.text.label),
  type: z.enum(['text', 'multiline', 'url']),
  required: z.boolean().optional(),
  default: z.string().max(DEFAULTS.text.templateValue).optional(),
  maxLength: z.number().int().min(1).max(DEFAULTS.text.templateValue).optional(),
});

/** A template.pnyx file. The deck it points to may use `{{key}}` placeholders for the declared variables. */
export const TemplateSchema = z
  .strictObject({
    name: slug,
    title: plain(DEFAULTS.text.title),
    description: plain(DEFAULTS.text.paragraph).optional(),
    version: z
      .string()
      .regex(/^\d+\.\d+\.\d+$/)
      .optional(),
    deck: localRef,
    theme: themeRef.optional(),
    variables: z.array(variableSchema).max(DEFAULTS.template.maxVariables),
  })
  .superRefine((template, ctx) => {
    const seen = new Set<string>();
    template.variables.forEach((variable, index) => {
      if (seen.has(variable.key))
        addCustom(ctx, 'E_SCHEMA_DUPLICATE_KEY', { key: variable.key }, [
          'variables',
          index,
          'key',
        ]);
      seen.add(variable.key);
    });
  });

/** A template deck with its variables. */
export type Template = z.output<typeof TemplateSchema>;
/** One variable a template asks for. */
export type TemplateVariable = z.output<typeof variableSchema>;

/** The values given for the variables of a template. */
export const VariableValuesSchema = z.record(
  z.string().regex(VARIABLE_KEY),
  z.string().max(DEFAULTS.text.templateValue),
);
