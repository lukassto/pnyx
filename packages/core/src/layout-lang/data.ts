// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type { LayoutDef } from '../schema/layout-def';

const X = DEFAULTS.extend;

type Field = LayoutDef['fields'][string];

/** The problem with a `list` or `items` value, or undefined when it fits. */
function listProblem(key: string, field: Field, value: unknown): string | undefined {
  if (!Array.isArray(value)) return `"${key}" must be a list`;
  const maxItems = field.maxItems ?? X.maxCustomItems;
  if (value.length > maxItems)
    return `"${key}" has ${value.length} items, the limit is ${maxItems}`;
  const isRecord = (item: unknown): boolean => typeof item === 'object' && item !== null;
  if (field.type === 'items' && !value.every(isRecord)) return `"${key}" must be a list of records`;
  if (field.type === 'list' && value.some((item) => typeof item !== 'string'))
    return `"${key}" must be a list of text`;
  return undefined;
}

/** The problem with a text value, or undefined when it fits. */
function textProblem(key: string, field: Field, value: unknown): string | undefined {
  if (typeof value !== 'string') return `"${key}" must be text`;
  const max = field.max ?? X.maxCustomText;
  return value.length > max
    ? `"${key}" is ${value.length} characters, the limit is ${max}`
    : undefined;
}

/** Checks the `data` of a custom slide against what the layout declares. Returns problem texts. */
export function checkLayoutData(def: LayoutDef, data: Readonly<Record<string, unknown>>): string[] {
  const problems: string[] = [];
  for (const key of Object.keys(data))
    if (def.fields[key] === undefined) problems.push(`"${key}" is not a field of this layout`);
  for (const [key, field] of Object.entries(def.fields)) {
    const value = data[key];
    if (value === undefined) {
      if (field.required === true) problems.push(`"${key}" is required`);
      continue;
    }
    const isList = field.type === 'list' || field.type === 'items';
    const problem = isList ? listProblem(key, field, value) : textProblem(key, field, value);
    if (problem !== undefined) problems.push(problem);
  }
  return problems;
}
