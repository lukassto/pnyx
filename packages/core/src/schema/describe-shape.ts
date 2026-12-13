// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { z } from 'zod';
import { WORD_LIMITS } from './primitives';
import { WORDS_WHEN } from './word-notes';

/** The parts of a Zod 4 schema definition that the descriptions read. */
export interface Def {
  type: string;
  shape?: Record<string, z.ZodType>;
  element?: z.ZodType;
  innerType?: z.ZodType;
  options?: z.ZodType[];
  entries?: Record<string, string | number>;
  values?: unknown[];
  checks?: { _zod: { def: Check } }[];
}

/** Length or range limits of a schema. */
export interface Bounds {
  minimum?: number;
  maximum?: number;
  format?: string;
}

interface Check {
  check?: string;
  minimum?: number;
  maximum?: number;
  value?: number;
  format?: string;
}

/** The definition object that Zod keeps on every schema. */
export const defOf = (schema: z.ZodType): Def =>
  (schema as unknown as { _zod: { def: Def } })._zod.def;

/** How each Zod check kind feeds the bounds. */
const CHECK_BOUNDS: Readonly<Record<string, (out: Bounds, c: Check) => void>> = {
  min_length: (out, c) => {
    if (c.minimum !== undefined) out.minimum = c.minimum;
  },
  max_length: (out, c) => {
    if (c.maximum !== undefined) out.maximum = c.maximum;
  },
  greater_than: (out, c) => {
    if (c.value !== undefined) out.minimum = c.value;
  },
  less_than: (out, c) => {
    if (c.value !== undefined) out.maximum = c.value;
  },
  number_format: (out, c) => {
    if (c.format !== undefined) out.format = c.format;
  },
};

/**
 * Length and range limits of a schema. Zod keeps them as checks in the definition (older versions
 * also summed them in `bag`), so both are read.
 */
export function boundsOf(schema: z.ZodType): Bounds {
  const out: Bounds = { ...(schema as unknown as { _zod: { bag?: Bounds } })._zod.bag };
  for (const entry of defOf(schema).checks ?? []) {
    const c = entry._zod.def;
    if (c.check !== undefined) CHECK_BOUNDS[c.check]?.(out, c);
  }
  return out;
}

/** The schema without `optional` and `default` wrappers. */
export function unwrap(schema: z.ZodType): z.ZodType {
  const def = defOf(schema);
  return (def.type === 'optional' || def.type === 'default') && def.innerType !== undefined
    ? unwrap(def.innerType)
    : schema;
}

const range = (min: number | undefined, max: number | undefined, unit: string): string => {
  if (min !== undefined && max !== undefined && min !== max) return `${min} to ${max} ${unit}`;
  if (max !== undefined) return `at most ${max} ${unit}`;
  return min === undefined ? '' : `at least ${min} ${unit}`;
};

function stringShape(schema: z.ZodType): string {
  const bag = boundsOf(schema);
  const words = WORD_LIMITS.get(schema);
  const when = WORDS_WHEN.get(schema);
  const limits = [
    bag.maximum === undefined ? '' : `max ${bag.maximum} chars`,
    words === undefined ? '' : `max ${words} words`,
    when === undefined ? '' : `max ${when.words} words ${when.when}`,
  ].filter((part) => part !== '');
  return limits.length === 0 ? 'string' : `string (${limits.join(', ')})`;
}

/** Fields of an object schema as `name` and `name?`, with the shape of each. */
function objectShape(shape: Record<string, z.ZodType>): string {
  const parts = Object.entries(shape).map(([key, value]) => {
    const optional = unwrap(value) !== value;
    return `${key}${optional ? '?' : ''}: ${shapeOf(unwrap(value))}`;
  });
  return `{ ${parts.join(', ')} }`;
}

function numberShape(min: number | undefined, max: number | undefined): string {
  if (min === undefined && max === undefined) return 'number';
  if (max === undefined) return `number at least ${min}`;
  if (min === undefined) return `number at most ${max}`;
  return `number ${min} to ${max}`;
}

function integerShape(bag: Bounds): string {
  return `integer${bag.minimum === undefined ? '' : ` ${bag.minimum} to ${bag.maximum ?? ''}`}`.trim();
}

function arrayShape(def: Def, bag: Bounds): string {
  const item = def.element === undefined ? 'values' : shapeOf(unwrap(def.element));
  const size = range(bag.minimum, bag.maximum, 'items');
  return size === '' ? `array of ${item}` : `array of ${item} (${size})`;
}

const listOf = (values: readonly unknown[]): string =>
  values.map((v) => JSON.stringify(v)).join(' | ');

const SHAPES: Readonly<Record<string, (schema: z.ZodType, def: Def, bag: Bounds) => string>> = {
  string: (schema) => stringShape(schema),
  number: (_schema, _def, bag) =>
    bag.format === 'safeint' || bag.format === 'int32'
      ? integerShape(bag)
      : numberShape(bag.minimum, bag.maximum),
  boolean: () => 'boolean',
  enum: (_schema, def) => listOf(Object.values(def.entries ?? {})),
  literal: (_schema, def) => listOf(def.values ?? []),
  array: (_schema, def, bag) => arrayShape(def, bag),
  object: (_schema, def) => objectShape(def.shape ?? {}),
  union: (_schema, def) =>
    [...new Set((def.options ?? []).map((o) => shapeOf(unwrap(o))))].join(' or '),
  record: () => 'object of text values',
};

/** A short, readable shape of a schema, such as `array of 2 to 4 { title: string, text: string }`. */
export function shapeOf(schema: z.ZodType): string {
  const def = defOf(schema);
  return SHAPES[def.type]?.(schema, def, boundsOf(schema)) ?? 'value';
}
