// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { mapZodIssues } from '../issues/from-zod';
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
