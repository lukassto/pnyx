// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { z } from 'zod';
import { exampleOf } from './describe-example';
import { defOf, shapeOf, unwrap } from './describe-shape';
import { fieldRule } from './limit-lines';
import { SlideSchema } from './slide';

/** One field of a slide type: whether it is required and what it looks like. */
export interface FieldDescription {
  readonly name: string;
  readonly required: boolean;
  /** Shape with the limits, such as `array of { title: string (max 40 chars, 5 words) } (2 to 4 items)`. */
  readonly shape: string;
}

/** What a slide type is made of, for docs, help and agents. */
export interface SlideTypeDescription {
  readonly type: string;
  /** Fields of this type only. */
  readonly fields: readonly FieldDescription[];
  /** A short valid slide of this type with the required fields. */
  readonly example: Readonly<Record<string, unknown>>;
}

/** Samples for fields whose parts depend on each other, which a generic sample cannot satisfy. */
const EXAMPLE_FIXES: Readonly<Record<string, Readonly<Record<string, unknown>>>> = {
  video: { youtube: 'a1B2c3D4ecQ' },
  demo: { url: 'https://example.org' },
  diagram: { source: 'flowchart LR\n  A[Write] --> B[Build]' },
  scene: {
    layout: 'row',
    nodes: [
      { id: 'write', label: 'Write' },
      { id: 'build', label: 'Build' },
    ],
    edges: [{ from: 'write', to: 'build' }],
  },
  table: {
    columns: ['Option', 'Cost'],
    rows: [
      ['Small', '10'],
      ['Large', '40'],
    ],
  },
};

/** The shape followed by the rule between fields, when the field has one. */
const withRule = (type: string, name: string, shape: string): string => {
  const rule = fieldRule(type, name);
  return rule === undefined ? shape : `${shape}. ${rule}`;
};

const options = (): z.ZodType[] => defOf(SlideSchema).options ?? [];
const shapeOfOption = (option: z.ZodType): Record<string, z.ZodType> => defOf(option).shape ?? {};
const typeOfOption = (option: z.ZodType): string => {
  const field = shapeOfOption(option).type;
  return field === undefined ? '' : String(defOf(field).values?.[0]);
};

/** The slide schema for a type name, or undefined for an unknown type. */
function slideSchemaFor(type: string): z.ZodType | undefined {
  return options().find((option) => typeOfOption(option) === type);
}

/** Field names that every slide type has: `id`, notes, timing, marks and the look fields. */
function commonKeys(): Set<string> {
  const lists = options().map((option) => new Set(Object.keys(shapeOfOption(option))));
  return new Set([...(lists[0] ?? [])].filter((key) => lists.every((list) => list.has(key))));
}

/** Every slide type in the schema, built-in and extended, with field shapes and a valid example. */
export function describeSlideTypes(): SlideTypeDescription[] {
  const common = commonKeys();
  return options().map((option) => {
    const type = typeOfOption(option);
    const own = Object.entries(shapeOfOption(option)).filter(([key]) => !common.has(key));
    const sample = exampleOf(option) as Record<string, unknown>;
    return {
      type,
      fields: own.map(([name, schema]) => ({
        name,
        required: unwrap(schema) === schema,
        shape: withRule(type, name, shapeOf(unwrap(schema))),
      })),
      example: { ...sample, ...EXAMPLE_FIXES[type] },
    };
  });
}

/** Field names that every slide has besides its type. */
export const commonSlideFields = (): string[] => [...commonKeys()].filter((key) => key !== 'type');

/** What a slide field expects: the keys of an object, with a sample, or the shape of another value. */
export interface Expectation {
  readonly shape: string;
  /** Keys of an object value, optional ones marked with `?`. Empty for other values. */
  readonly keys: readonly string[];
  readonly example: unknown;
}

/** The schema of the value at `path` inside a slide of `type`, or undefined when there is none. */
export function expectationAt(type: string, path: readonly PropertyKey[]): Expectation | undefined {
  let current: z.ZodType | undefined = slideSchemaFor(type);
  for (const key of path) {
    if (current === undefined) return undefined;
    const def = defOf(unwrap(current));
    if (def.type === 'object') current = def.shape?.[String(key)];
    else if (def.type === 'array') current = def.element;
    else return undefined;
  }
  if (current === undefined) return undefined;
  const target = unwrap(current);
  const def = defOf(target);
  const keys =
    def.type === 'object'
      ? Object.entries(def.shape ?? {}).map(([k, v]) => (unwrap(v) === v ? k : `${k}?`))
      : [];
  return {
    shape: shapeOf(target),
    keys,
    example: exampleOf(target, path.at(-1)?.toString() ?? ''),
  };
}
