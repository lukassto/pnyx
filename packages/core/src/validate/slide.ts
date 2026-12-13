// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { mapZodIssues } from '../issues/from-zod';
import type { Issue } from '../issues/types';
import { valueAt } from '../issues/zod-path';
import { TB_PREFIX } from '../schema/primitives';
import type { MapContext } from '../issues/from-zod';
import { fail, ok } from '../result';
import type { Result } from '../result';
import { EXTENDED_SLIDE_TYPES, SLIDE_TYPES, SlideSchema, slideKeyOrder } from '../schema/slide';
import type { ExtendedSlideType, SlideInput, SlideType } from '../schema/slide';

const ALL_TYPES: readonly string[] = [...SLIDE_TYPES, ...EXTENDED_SLIDE_TYPES];
const isSlideType = (value: unknown): value is SlideType | ExtendedSlideType =>
  ALL_TYPES.includes(value as string);

/** Validates one raw slide value against the schema and maps failures to issues. */
export function validateSlide(
  raw: unknown,
  slideNumber: number,
  lineOf?: MapContext['lineOf'],
): Result<SlideInput> {
  const parsed = SlideSchema.safeParse(raw);
  if (parsed.success) return ok(parsed.data);
  const type =
    typeof raw === 'object' && raw !== null ? (raw as { type?: unknown }).type : undefined;
  const context: MapContext = {
    root: raw,
    slide: slideNumber,
    ...(lineOf === undefined ? {} : { lineOf }),
    ...(isSlideType(type) ? { knownKeys: slideKeyOrder(type), slideType: type } : {}),
  };
  return fail(mapZodIssues(parsed.error.issues, context, ALL_TYPES));
}

/** Word-limit codes that free mode reports as warnings: the text is valid, only long. */
const WORD_CODES: readonly string[] = [
  `${TB_PREFIX}E_SCHEMA_TOO_MANY_WORDS`,
  `${TB_PREFIX}E_SCHEMA_CARDS_FOUR_WORDS`,
];

type PathKey = string | number;

const isWordIssue = (issue: { code: string; message: string }): boolean =>
  issue.code === 'custom' && WORD_CODES.includes(issue.message);

/** A deep copy of plain YAML data, so a stand-in text never changes the caller's value. */
const copy = (value: unknown): unknown => structuredClone(value);

function setAt(root: unknown, path: readonly PathKey[], value: unknown): void {
  let current = root as Record<PathKey, unknown>;
  for (const key of path.slice(0, -1)) current = current[key] as Record<PathKey, unknown>;
  const last = path[path.length - 1];
  if (last !== undefined) current[last] = value;
}

/**
 * Validates a slide in free mode. When the only problems are word limits, each long text is
 * swapped for a one-word stand-in, the slide is checked again and the original texts are put
 * back, so every other rule (length in characters, links, safety) still holds. The word limits
 * come back as warnings.
 */
export function validateSlideRelaxed(
  raw: unknown,
  slideNumber: number,
  lineOf?: MapContext['lineOf'],
): Result<{ slide: SlideInput; warnings: Issue[] }> {
  const first = SlideSchema.safeParse(raw);
  if (first.success) return ok({ slide: first.data, warnings: [] });
  const issues = first.error.issues;
  const strict = validateSlide(raw, slideNumber, lineOf);
  if (!issues.every(isWordIssue) || strict.ok)
    return strict.ok ? ok({ slide: strict.value, warnings: [] }) : strict;
  const texts = issues
    .map((issue) => issue.path.filter((k): k is PathKey => typeof k !== 'symbol'))
    .filter((path) => typeof valueAt(raw, path) === 'string');
  const standIn = copy(raw);
  for (const path of texts) setAt(standIn, path, 'x');
  const second = SlideSchema.safeParse(standIn);
  if (!second.success) return strict;
  const slide = second.data as unknown;
  for (const path of texts) setAt(slide, path, valueAt(raw, path));
  const warnings = strict.error.map((issue) => ({ ...issue, severity: 'warning' as const }));
  return ok({ slide: slide as SlideInput, warnings });
}
