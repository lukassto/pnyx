// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { hint } from '../messages/hints';
import { classify, list } from './classify-zod';
import type { MapContext, ZodIssue } from './classify-zod';
import { commonSlideFields, expectationAt } from '../schema/describe';
import { closest, synonym } from './suggest';
import { errorIssue } from './make';
import type { Issue } from './types';
import { formatPath } from './zod-path';
import type { PathKey } from './zod-path';

export type { MapContext } from './classify-zod';

/** The fields a slide of `type` has besides the ones every slide shares. */
const ownFields = (ctx: MapContext): readonly string[] => {
  const common = new Set(['type', ...commonSlideFields()]);
  return (ctx.knownKeys ?? []).filter((key) => !common.has(key));
};

/** The keys allowed where an unknown key sits, and the hint that lists them. */
function allowedAt(issue: ZodIssue, ctx: MapContext): { keys: readonly string[]; tail: string } {
  const type = ctx.slideType;
  if (issue.path.length === 0) {
    if (type === undefined) return { keys: ctx.knownKeys ?? [], tail: '' };
    const own = ownFields(ctx);
    return {
      keys: ctx.knownKeys ?? [],
      tail: hint('allowedSlide', { type, keys: own.join(', ') }),
    };
  }
  const keys = (type === undefined ? undefined : expectationAt(type, issue.path))?.keys ?? [];
  const bare = keys.map((k) => k.replace(/\?$/, ''));
  return {
    keys: bare,
    tail: bare.length === 0 ? '' : hint('allowedHere', { keys: bare.join(', ') }),
  };
}

/**
 * The fix for an unknown key: the caller's own, or a near spelling, followed by the keys that are
 * allowed at that place, so an agent can correct the field without opening the reference.
 */
function unknownKeySuggestion(issue: ZodIssue, key: string, ctx: MapContext): string {
  const own = ctx.suggestKey?.(issue.path, key);
  if (own !== undefined) return own;
  const { keys, tail } = allowedAt(issue, ctx);
  const near = synonym(key, keys) ?? closest(key, keys);
  return `${near === undefined ? hint('removeOrSpell') : hint('didYouMean', { near })}${tail}`;
}

/** "Did you mean" for a misspelt slide type, as the start of the fix, or nothing. */
const nearType = (params: { type?: unknown }, names: readonly string[]): string => {
  const near = closest(String(params.type), names);
  return near === undefined ? '' : `${hint('didYouMean', { near })} `;
};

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
    const filled =
      'allowed' in params && params.allowed === '' ? { ...params, allowed: list(names) } : params;
    const full =
      code === 'E_SCHEMA_UNKNOWN_SLIDE_TYPE'
        ? { ...filled, near: nearType(params, names) }
        : filled;
    out.push(errorIssue(code, full, locate(ctx, issue.path)));
  }
  return out;
}
