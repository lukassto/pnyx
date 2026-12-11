// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { z } from 'zod';
import { DEFAULTS } from '../config/defaults';
import type { IssueCode } from '../messages/codes';
import { hasHiddenChars, hasLineBreak, hasTab } from '../text/chars';
import { inlineToPlain, parseInline } from '../text/inline';
import { isLocalRef, isSafeUrl } from '../text/url';

/** Marker for custom issues. The issue mapper turns `tb:CODE` back into a catalog entry. */
export const TB_PREFIX = 'tb:';

/** The part of zod's refinement context this module needs. */
export interface IssueSink {
  addIssue(issue: {
    code: 'custom';
    message: string;
    params: object;
    path: (string | number)[];
  }): void;
}

/** Reports a catalog code on the field being refined. */
export function addCustom(
  ctx: IssueSink,
  code: IssueCode,
  params: Record<string, string | number> = {},
  path: (string | number)[] = [],
): void {
  ctx.addIssue({ code: 'custom', message: `${TB_PREFIX}${code}`, params, path });
}

interface TextOptions {
  multiline?: boolean;
  inline?: boolean;
  allowTab?: boolean;
  /** Maximum number of words in the visible text. */
  words?: number;
}

/** Words in the visible text, after inline syntax is read. */
export function countWords(text: string): number {
  const matches = inlineToPlain(parseInline(text).nodes).match(/\S+/g);
  return matches === null ? 0 : matches.length;
}

function checkChars(value: string, ctx: IssueSink, options: TextOptions): void {
  if (hasHiddenChars(value) || value.includes('\r')) addCustom(ctx, 'E_SCHEMA_FORBIDDEN_CHARS');
  if (!options.multiline && hasLineBreak(value)) addCustom(ctx, 'E_SCHEMA_MULTILINE_NOT_ALLOWED');
  if (!options.allowTab && hasTab(value)) addCustom(ctx, 'E_SCHEMA_FORBIDDEN_CHARS');
}

/** Reports each distinct inline problem once: raw HTML, a bad icon, an unsafe link. */
function checkInline(value: string, ctx: IssueSink): void {
  const reported = new Set<string>();
  for (const problem of parseInline(value).problems) {
    const key = `${problem.code}:${problem.href ?? ''}`;
    if (reported.has(key)) continue;
    reported.add(key);
    if (problem.code === 'E_SCHEMA_HTML_NOT_ALLOWED') addCustom(ctx, 'E_SCHEMA_HTML_NOT_ALLOWED');
    else if (problem.code === 'E_SCHEMA_ICON_INVALID')
      addCustom(ctx, 'E_SCHEMA_ICON_INVALID', { icon: problem.href ?? '' });
    else addCustom(ctx, 'E_SCHEMA_UNSAFE_LINK', { href: problem.href ?? '' });
  }
}

function checkText(value: string, ctx: IssueSink, options: TextOptions): void {
  checkChars(value, ctx, options);
  if (options.words !== undefined) {
    const count = countWords(value);
    if (count > options.words)
      addCustom(ctx, 'E_SCHEMA_TOO_MANY_WORDS', { count, max: options.words });
  }
  if (options.inline === true) checkInline(value, ctx);
}

/**
 * Word limits by schema instance, written once while the schemas are built. The word limit is a
 * refinement, so it is invisible to JSON Schema; the generated field descriptions read it from
 * here. A WeakMap keeps it off the Zod objects and lets them be collected.
 */
export const WORD_LIMITS = new WeakMap<object, number>();

const withWords = (schema: z.ZodString, words: number | undefined): z.ZodString => {
  if (words !== undefined) WORD_LIMITS.set(schema, words);
  return schema;
};

/**
 * Display text on one line with the inline subset. `words` is the design-system word limit.
 * `min` is 0 only where an empty cell is meaningful, such as the corner of a table header.
 */
export const inline = (max: number, words?: number, min = 1): z.ZodString =>
  withWords(
    z
      .string()
      .min(min)
      .max(max)
      .superRefine((v, ctx) => {
        checkText(v, ctx, { inline: true, ...(words === undefined ? {} : { words }) });
      }),
    words,
  );

/** Display text that may span lines. */
export const paragraph = (max: number, words?: number): z.ZodString =>
  withWords(
    z
      .string()
      .min(1)
      .max(max)
      .superRefine((v, ctx) => {
        checkText(v, ctx, {
          inline: true,
          multiline: true,
          ...(words === undefined ? {} : { words }),
        });
      }),
    words,
  );

/** Source text of any kind on several lines, with no inline syntax interpreted. */
export const sourceText = (max: number): z.ZodString =>
  z
    .string()
    .min(1)
    .max(max)
    .superRefine((v, ctx) => {
      checkText(v, ctx, { multiline: true });
    });

/** Plain text on one line, no inline syntax interpreted. */
export const plain = (max: number): z.ZodString =>
  z
    .string()
    .min(1)
    .max(max)
    .superRefine((v, ctx) => {
      checkText(v, ctx, {});
    });

/** Speaker notes: multi-line, may be empty. */
export const notesText = (max: number): z.ZodString =>
  z
    .string()
    .max(max)
    .superRefine((v, ctx) => {
      checkText(v, ctx, { inline: true, multiline: true });
      if (v.split('\n').some((line) => line.trim() === '---'))
        addCustom(ctx, 'E_SCHEMA_NOTES_RESERVED');
    });

/** Source code: several lines, tabs allowed, with limits on lines and line length. */
export const codeText = z
  .string()
  .min(1)
  .max(DEFAULTS.text.code)
  .superRefine((value, ctx) => {
    checkText(value, ctx, { multiline: true, allowTab: true });
    const lines = value.replace(/\n$/, '').split('\n');
    const maxLines = DEFAULTS.text.codeLines;
    if (lines.length > maxLines)
      addCustom(ctx, 'E_SCHEMA_CODE_TOO_MANY_LINES', { count: lines.length, max: maxLines });
    const maxLength = DEFAULTS.text.codeLineLength;
    lines.forEach((line, index) => {
      if (line.length > maxLength) {
        addCustom(ctx, 'E_SCHEMA_CODE_LINE_TOO_LONG', {
          line: index + 1,
          length: line.length,
          max: maxLength,
        });
      }
    });
  });

/** An https, mailto or relative URL. */
export const url = z
  .string()
  .min(1)
  .max(DEFAULTS.text.url)
  .superRefine((v, ctx) => {
    if (!isSafeUrl(v)) addCustom(ctx, 'E_SCHEMA_UNSAFE_URL');
  });

/** A file inside the deck folder (images, logos, fonts). */
export const localRef = z
  .string()
  .min(1)
  .max(DEFAULTS.text.path)
  .superRefine((v, ctx) => {
    if (!isLocalRef(v)) addCustom(ctx, 'E_SCHEMA_UNSAFE_PATH');
  });

/** A lower-case word or words joined by hyphens. */
export const slug = z
  .string()
  .min(1)
  .max(DEFAULTS.slide.maxIdLength)
  .superRefine((v, ctx) => {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v)) addCustom(ctx, 'E_SCHEMA_INVALID_SLUG');
  });

/** Slide ids are branded so a free-form string cannot be passed where an id is expected. */
export const slideId = slug.brand<'SlideId'>();
export type SlideId = z.output<typeof slideId>;

/** Text that renders as nothing; used by the empty-text warning. */
export const isVisiblyEmpty = (value: string): boolean =>
  inlineToPlain(parseInline(value).nodes).trim() === '';

/** The colour role of a value, resolved by the theme. */
export const tone = z.enum(['neutral', 'accent', 'good', 'bad']);

/** A fraction from 0 to 1. */
export const unit = z.number().min(0).max(1);
