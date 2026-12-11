// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { errorIssue } from '../issues/make';
import type { Issue } from '../issues/types';
import { fail, ok } from '../result';
import type { Result } from '../result';
import type { SlideInput } from '../schema/slide';
import { validateSlide, validateSlideRelaxed } from '../validate/slide';
import { isFreeMode } from '../validate/trust';
import { mapStrings } from './map-text';
import { expandSpotFields } from './spot';
import type { ParseOptions } from './map-text';
import { BLOCK_OPEN } from './split';
import type { Chunk } from './split';
import { parseYamlBlock } from './yaml-block';

const NOTES = /^Notes:[ \t]*(.*)$/;

/** The index of the first line that is not blank, or -1. */
const firstText = (lines: readonly string[], from: number): number =>
  lines.findIndex((line, index) => index >= from && line.trim() !== '');

function readNotes(
  lines: readonly string[],
  from: number,
  startLine: number,
  slide: number,
): Result<string | undefined> {
  const start = firstText(lines, from);
  if (start < 0) return ok(undefined);
  const head = NOTES.exec(lines[start] ?? '');
  if (head === null) {
    const text = (lines[start] ?? '').trim().slice(0, 40);
    return fail([
      errorIssue(
        'E_PARSE_TEXT_OUTSIDE_BLOCK',
        { text },
        { slide, path: '', line: startLine + start },
      ),
    ]);
  }
  const body = [head[1] ?? '', ...lines.slice(start + 1)].join('\n').trim();
  return ok(body);
}

interface BlockBounds {
  readonly type: string;
  /** Index of the `::: type` line. */
  readonly open: number;
  /** Index of the closing `:::` line. */
  readonly close: number;
  /** 1-based source line of the opening line, used for errors about the block as a whole. */
  readonly openLine: number;
}

/** Finds the opening and closing lines of the slide block. */
function findBlock(chunk: Chunk, slide: number): Result<BlockBounds> {
  const { lines, startLine } = chunk;
  const open = firstText(lines, 0);
  const head = open < 0 ? null : BLOCK_OPEN.exec(lines[open] ?? '');
  const openLine = startLine + Math.max(open, 0);
  if (head === null)
    return fail([
      errorIssue('E_PARSE_BLOCK_MISSING', { slide }, { slide, path: '', line: openLine }),
    ]);
  const type = head[1] ?? '';
  const close = lines.findIndex((line, index) => index > open && line.trimEnd() === ':::');
  if (close < 0)
    return fail([
      errorIssue('E_PARSE_BLOCK_UNCLOSED', { type }, { slide, path: '', line: openLine }),
    ]);
  return ok({ type, open, close, openLine });
}

type LineOf = (path: readonly PropertyKey[]) => number | undefined;

/** Schema check of one slide. In free mode word limits land in `warnings` instead of failing. */
function check(
  fields: unknown,
  slide: number,
  lineOf: LineOf,
  free: boolean,
  warnings: Issue[] | undefined,
): Result<SlideInput> {
  if (!free) return validateSlide(fields, slide, lineOf);
  const relaxed = validateSlideRelaxed(fields, slide, lineOf);
  if (!relaxed.ok) return relaxed;
  warnings?.push(...relaxed.value.warnings);
  return ok(relaxed.value.slide);
}

/**
 * Parses one slide chunk (block, YAML fields, notes) and validates it against the schema.
 * `warnings` collects what free mode turned from an error into a warning.
 */
export function parseSlideChunk(
  chunk: Chunk,
  slide: number,
  options: ParseOptions = {},
  warnings?: Issue[],
): Result<SlideInput> {
  const { lines, startLine } = chunk;
  const block = findBlock(chunk, slide);
  if (!block.ok) return fail(block.error);
  const { type, open, close, openLine } = block.value;
  const bodyStart = open + 1;
  const yaml = parseYamlBlock(
    lines.slice(bodyStart, close).join('\n'),
    startLine + bodyStart,
    slide,
  );
  if (yaml.block === undefined) return fail(yaml.issues);
  const { value, lineOf } = yaml.block;
  const notes = readNotes(lines, close + 1, startLine, slide);
  if (!notes.ok) return fail(notes.error);
  const mapText = options.mapText;
  const values = mapText === undefined ? value : (mapStrings(value, mapText) as typeof value);
  const fields = expandSpotFields({ ...values, type });
  const issues: Issue[] = [];
  // Notes may follow the block or sit in the YAML, giving both would leave the text ambiguous.
  if (notes.value !== undefined) {
    if ('notes' in fields)
      issues.push(
        errorIssue(
          'E_PARSE_NOTES_DUPLICATE',
          {},
          { slide, path: 'notes', line: lineOf(['notes']) ?? openLine },
        ),
      );
    else Object.assign(fields, { notes: mapText?.(notes.value) ?? notes.value });
  }
  const checked = check(
    fields,
    slide,
    (path) =>
      // The type and whole-slide errors have no YAML line of their own, so they point at the opening fence.
      path[0] === 'type' || path.length === 0 ? openLine : lineOf(path),
    isFreeMode(options.owner),
    warnings,
  );
  if (!checked.ok) issues.push(...checked.error);
  return issues.length > 0 ? fail(issues) : ok(checked.ok ? checked.value : (fields as SlideInput));
}
