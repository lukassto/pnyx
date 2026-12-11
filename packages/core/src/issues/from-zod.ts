// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { hint } from '../messages/hints';
import { classify, list } from './classify-zod';
import type { MapContext, ZodIssue } from './classify-zod';
import { closest } from './suggest';
import { errorIssue } from './make';
import type { Issue } from './types';
import { formatPath } from './zod-path';
import type { PathKey } from './zod-path';

export type { MapContext } from './classify-zod';

/** The fix for an unknown key: the caller's own, a near spelling, or "remove or spell". */
function unknownKeySuggestion(issue: ZodIssue, key: string, ctx: MapContext): string {
  const near = issue.path.length === 0 && ctx.knownKeys ? closest(key, ctx.knownKeys) : undefined;
  return (
    ctx.suggestKey?.(issue.path, key) ??
    (near === undefined ? hint('removeOrSpell') : hint('didYouMean', { near }))
  );
}

const locate = (ctx: MapContext, path: readonly PathKey[]) => {
  const line = ctx.lineOf?.(path);
  return {
    path: formatPath(path),
    ...(ctx.slide === undefined ? {} : { slide: ctx.slide }),
    ...(line === undefined ? {} : { line }),
  };
};

/** Whether a branch of a union failed only because the value has another type or literal. */
const wrongShape = (branch: readonly ZodIssue[]): boolean =>
  branch.some(
    (i) => i.path.length === 0 && (i.code === 'invalid_type' || i.code === 'invalid_value'),
  );

/**
 * A union such as "`none` or a list" fails as a whole. When exactly one branch has the shape of
 * the value, its own issues say more (too many items, a word limit), so they replace the union.
 */
function unwrapUnion(issue: ZodIssue): readonly ZodIssue[] {
  if (issue.code !== 'invalid_union') return [issue];
  const branches = (issue as { errors?: ZodIssue[][] }).errors ?? [];
  const fitting = branches.filter((branch) => branch.length > 0 && !wrongShape(branch));
  const only = fitting.length === 1 ? fitting[0] : undefined;
  if (only === undefined) return [issue];
  return only.flatMap((inner) => unwrapUnion({ ...inner, path: [...issue.path, ...inner.path] }));
}

/** Turns zod issues into catalog-backed issues with slide number, path, line and a suggested fix. */
export function mapZodIssues(
  issues: readonly ZodIssue[],
  ctx: MapContext,
  allowedTypes: readonly string[],
): Issue[] {
  const out: Issue[] = [];
  for (const issue of issues.flatMap(unwrapUnion)) {
    if (issue.code === 'unrecognized_keys') {
      for (const key of issue.keys)
        out.push(
          errorIssue(
            'E_SCHEMA_UNKNOWN_FIELD',
            {
              key,
              field: formatPath(issue.path) || 'slide',
              suggestion: unknownKeySuggestion(issue, key, ctx),
            },
            locate(ctx, [...issue.path, key]),
          ),
        );
      continue;
    }
    const { code, params } = classify(issue, ctx);
    const names =
      code === 'E_SCHEMA_UNKNOWN_SLIDE_TYPE' ? (ctx.slideTypes ?? allowedTypes) : allowedTypes;
    const full =
      'allowed' in params && params.allowed === '' ? { ...params, allowed: list(names) } : params;
    out.push(errorIssue(code, full, locate(ctx, issue.path)));
  }
  return out;
}
