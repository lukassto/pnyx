// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { errorIssue } from '../issues/make';
import { fail, ok } from '../result';
import type { Result } from '../result';

/** A run of lines of the source with the line number it starts at. */
export interface Chunk {
  lines: string[];
  /** 1-based line number of the first line of the chunk. */
  startLine: number;
}

/** The source cut into frontmatter and slide chunks. */
export interface SplitSource {
  frontmatter: Chunk;
  slides: Chunk[];
}

/** The opening line of a slide block: `::: type`. */
export const BLOCK_OPEN = /^:::[ \t]*([A-Za-z][A-Za-z0-9_-]*)[ \t]*$/;
const isSeparator = (line: string): boolean => line.trimEnd() === '---';
const isClose = (line: string): boolean => line.trimEnd() === ':::';

/** Normalises line endings and drops a byte order mark. */
export function toLines(source: string): string[] {
  const text = source.startsWith('\ufeff') ? source.slice(1) : source;
  return text.replace(/\r\n/g, '\n').split('\n');
}

/** Cuts the lines after the frontmatter into slide chunks. */
function splitSlides(lines: readonly string[], first: number): Chunk[] {
  const slides: Chunk[] = [];
  let current: Chunk = { lines: [], startLine: first + 1 };
  let state: 'before' | 'inside' | 'after' = 'before';
  const finish = (nextStart: number): void => {
    if (current.lines.some((line) => line.trim() !== '')) slides.push(current);
    current = { lines: [], startLine: nextStart };
    state = 'before';
  };
  for (let index = first; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    if (state !== 'inside' && isSeparator(line)) {
      finish(index + 2);
      continue;
    }
    if (state === 'before' && BLOCK_OPEN.test(line)) state = 'inside';
    else if (state === 'inside' && isClose(line)) state = 'after';
    current.lines.push(line);
  }
  finish(lines.length + 1);
  return slides;
}

/**
 * Cuts the file into the frontmatter and one chunk per slide. A `---` line separates slides
 * only outside a `::: type` block, and only the first block of a chunk counts, so notes may
 * contain anything except a line that is only `---`.
 */
export function splitSource(lines: readonly string[]): Result<SplitSource> {
  const first = lines.findIndex((line) => line.trim() !== '');
  if (first < 0 || !isSeparator(lines[first] ?? '')) {
    return fail([
      errorIssue('E_PARSE_FRONTMATTER_MISSING', {}, { path: '', line: Math.max(first, 0) + 1 }),
    ]);
  }
  const close = lines.findIndex((line, index) => index > first && isSeparator(line));
  if (close < 0) {
    return fail([
      errorIssue(
        'E_PARSE_FRONTMATTER_UNCLOSED',
        { line: first + 1 },
        { path: '', line: first + 1 },
      ),
    ]);
  }
  const frontmatter: Chunk = { lines: lines.slice(first + 1, close), startLine: first + 2 };
  return ok({ frontmatter, slides: splitSlides(lines, close + 1) });
}
