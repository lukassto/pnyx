// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { z } from 'zod';
import { ISSUE_CODES } from '../messages/codes';
import type { IssueCode } from '../messages/codes';
import { hint } from '../messages/hints';
import type { MessageParams } from '../messages/format';
import { expectationAt } from '../schema/describe';
import { TB_PREFIX } from '../schema/primitives';
import { formatPath, valueAt } from './zod-path';
import type { PathKey } from './zod-path';

/** One issue of a Zod parse. */
export type ZodIssue = z.core.$ZodIssue;

/** What the mapper knows about the value it maps issues for. */
export interface MapContext {
  /** The raw value that was validated, used to tell a missing field from a wrong type. */
  root: unknown;
  slide?: number;
  /** Maps a field path to a source line when the value came from a file. */
  lineOf?: (path: readonly PathKey[]) => number | undefined;
  /** Allowed keys at the top level of the object, for "did you mean" hints. */
  knownKeys?: readonly string[];
  /** Names a "unknown slide type" fix lists, when the allowed list passed in is about something else. */
  slideTypes?: readonly string[];
  /** The slide type when the value is a slide, so a wrong value can say what it expects. */
  slideType?: string;
  /** The fix for an unknown key at a path, when the caller knows better than "did you mean". */
  suggestKey?: (path: readonly PathKey[], key: string) => string | undefined;
}

/** A value as the text of a message: strings as they are, anything else as JSON. */
const shown = (value: unknown): string =>
  typeof value === 'string' ? value : JSON.stringify(value);

/** `a string`, `an object`: the article follows the first letter. */
const withArticle = (word: string): string => `${/^[aeiou]/.test(word) ? 'an' : 'a'} ${word}`;

/** The keys and a sample of what a slide field expects, as the tail of a fix. */
function shapeHint(issue: ZodIssue, ctx: MapContext): string {
  const path = issue.path;
  const inOperation = path[0] === 'operations' && path[2] === 'slide';
  const type = inOperation ? valueAt(ctx.root, [...path.slice(0, 3), 'type']) : ctx.slideType;
  if (typeof type !== 'string') return '';
  const found = expectationAt(type, inOperation ? path.slice(3) : path);
  if (found === undefined || found.keys.length === 0) return '';
  return hint('shape', { keys: found.keys.join(', '), example: JSON.stringify(found.example) });
}

/** Values as a quoted, comma-separated list for a message. */
export const list = (values: readonly unknown[]): string =>
  values.map((v) => `"${String(v)}"`).join(', ');

interface Classified {
  readonly code: IssueCode;
  readonly params: MessageParams;
}

/** What the issue is about, read once and shared by the per-code classifiers. */
interface Facts {
  readonly issue: ZodIssue;
  readonly ctx: MapContext;
  readonly field: string;
  readonly original: unknown;
  readonly length: number;
}

const isSlideList = (issue: ZodIssue): boolean =>
  issue.path[0] === 'slides' && issue.path.length === 1;

function classifyCustom({ issue, field }: Facts): Classified {
  const raw = issue.message.startsWith(TB_PREFIX) ? issue.message.slice(TB_PREFIX.length) : '';
  const code = (ISSUE_CODES as readonly string[]).includes(raw)
    ? (raw as IssueCode)
    : 'E_SCHEMA_SCHEMA_INVALID';
  const params = (issue as { params?: MessageParams }).params ?? {};
  return { code, params: { field, detail: issue.message, ...params } };
}

function classifyType(facts: Facts & { issue: z.core.$ZodIssueInvalidType }): Classified {
  const { issue, ctx, field, original } = facts;
  if (original === undefined) return { code: 'E_SCHEMA_REQUIRED', params: { field } };
  return {
    code: 'E_SCHEMA_TYPE_MISMATCH',
    params: { field, expected: withArticle(issue.expected), shape: shapeHint(issue, ctx) },
  };
}

function classifyTooBig(facts: Facts & { issue: z.core.$ZodIssueTooBig }): Classified {
  const { issue, field, length } = facts;
  const max = Number(issue.maximum);
  if (issue.origin === 'array')
    return {
      code: isSlideList(issue) ? 'E_SCHEMA_TOO_MANY_SLIDES' : 'E_SCHEMA_TOO_MANY_ITEMS',
      params: { field, count: length, max },
    };
  if (issue.origin === 'string')
    return { code: 'E_SCHEMA_TEXT_TOO_LONG', params: { field, length, max } };
  return { code: 'E_SCHEMA_OUT_OF_RANGE', params: { field, range: `at most ${max}` } };
}

function classifyTooSmall(facts: Facts & { issue: z.core.$ZodIssueTooSmall }): Classified {
  const { issue, field, length } = facts;
  const min = Number(issue.minimum);
  if (issue.origin === 'array')
    return {
      code: isSlideList(issue) ? 'E_SCHEMA_NO_SLIDES' : 'E_SCHEMA_TOO_FEW_ITEMS',
      params: { field, count: length, min },
    };
  if (issue.origin === 'string') return { code: 'E_SCHEMA_TEXT_TOO_SHORT', params: { field, min } };
  return { code: 'E_SCHEMA_OUT_OF_RANGE', params: { field, range: `at least ${min}` } };
}

function classifyUnion({ issue, field, original }: Facts): Classified {
  const last = issue.path[issue.path.length - 1];
  if (original === undefined) return { code: 'E_SCHEMA_REQUIRED', params: { field } };
  if (last === 'op')
    return { code: 'E_OP_UNKNOWN_OPERATION', params: { type: shown(original), allowed: '' } };
  if (last === 'type')
    return {
      code: 'E_SCHEMA_UNKNOWN_SLIDE_TYPE',
      params: { field, type: shown(original), allowed: '' },
    };
  // Any other union, such as a slide id or a number, has no list of names to offer.
  return { code: 'E_SCHEMA_INVALID_FORMAT', params: { field } };
}

/** Maps one zod issue to a catalog code and its message parameters. */
export function classify(issue: ZodIssue, ctx: MapContext): Classified {
  const original = valueAt(ctx.root, issue.path);
  const facts = {
    issue,
    ctx,
    field: formatPath(issue.path) || 'slide',
    original,
    length: typeof original === 'string' || Array.isArray(original) ? original.length : 0,
  };
  switch (issue.code) {
    case 'custom':
      return classifyCustom(facts);
    case 'invalid_type':
      return classifyType({ ...facts, issue });
    case 'too_big':
      return classifyTooBig({ ...facts, issue });
    case 'too_small':
      return classifyTooSmall({ ...facts, issue });
    case 'invalid_value':
      return {
        code: 'E_SCHEMA_INVALID_VALUE',
        params: { field: facts.field, allowed: list(issue.values) },
      };
    case 'invalid_union':
      return classifyUnion(facts);
    default:
      return { code: 'E_SCHEMA_INVALID_FORMAT', params: { field: facts.field } };
  }
}
