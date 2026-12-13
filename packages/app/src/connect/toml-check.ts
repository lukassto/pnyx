// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

const HEADER = /^\[\[?\s*[^[\]]+\s*\]\]?$/;
const KEY =
  /^(?:[A-Za-z0-9_-]+|"[^"]*"|'[^']*')(?:\s*\.\s*(?:[A-Za-z0-9_-]+|"[^"]*"|'[^']*'))*\s*=\s*\S/;

/** A line without its comment, and the bracket depth and open multi-line string it leaves behind. */
interface Scan {
  readonly text: string;
  readonly depth: number;
  readonly open: string | null;
  /** A single-line string that was not closed before the line ended. */
  readonly unclosed: boolean;
}

/** Where a scan of one line stands: inside a string or not, and how deep in brackets. */
interface Cursor {
  depth: number;
  multi: string | null;
  quote: string | null;
  out: string;
  /** How many characters the step consumed beyond the first. */
  skip: number;
}

const BRACKETS: Readonly<Record<string, number>> = { '[': 1, '{': 1, ']': -1, '}': -1 };
const TRIPLES = ['"""', "'''"];

/** One character outside of any string: brackets change the depth, quotes open a string. */
function plain(c: Cursor, ch: string, triple: string): void {
  if (TRIPLES.includes(triple)) {
    c.multi = triple;
    c.out += triple;
    c.skip = 2;
  } else if (ch === '"' || ch === "'") {
    c.quote = ch;
    c.out += ch;
  } else {
    c.depth += BRACKETS[ch] ?? 0;
    c.out += ch;
  }
}

/** One character inside a string: a closing quote, an escape, or text. */
function inside(c: Cursor, line: string, i: number, triple: string): void {
  if (c.multi !== null) {
    if (triple === c.multi) {
      c.multi = null;
      c.out += triple;
      c.skip = 2;
    }
    return;
  }
  const ch = line.charAt(i);
  c.out += ch;
  if (ch === '\\' && c.quote === '"') {
    c.out += line.charAt(i + 1);
    c.skip = 1;
  } else if (ch === c.quote) c.quote = null;
}

/** Walks one line outside of strings, so a `#` or a bracket inside a string is not counted. */
function scanLine(line: string, depth: number, open: string | null): Scan {
  const c: Cursor = { depth, multi: open, quote: null, out: '', skip: 0 };
  for (let i = 0; i < line.length; i += 1 + c.skip) {
    c.skip = 0;
    const triple = line.slice(i, i + 3);
    if (c.multi === null && c.quote === null) {
      if (line.charAt(i) === '#') break;
      plain(c, line.charAt(i), triple);
    } else inside(c, line, i, triple);
  }
  return { text: c.out.trim(), depth: c.depth, open: c.multi, unclosed: c.quote !== null };
}

/**
 * A light check that a TOML file has the shape this package can edit: tables, `key = value` lines
 * and values that run over several lines. It is not a full parser, so it errs on refusing. Returns
 * the first problem, or undefined.
 */
export function tomlProblem(text: string): string | undefined {
  let depth = 0;
  let open: string | null = null;
  for (const [index, raw] of text.split('\n').entries()) {
    const inValue = depth > 0 || open !== null;
    const scan = scanLine(raw.replace(/\r$/, ''), depth, open);
    depth = scan.depth;
    open = scan.open;
    if (scan.unclosed) return `line ${index + 1} has a string that is not closed`;
    if (inValue || scan.text === '') continue;
    if (!HEADER.test(scan.text) && !KEY.test(scan.text))
      return `line ${index + 1} is not valid TOML`;
    if (depth < 0) return `line ${index + 1} closes a bracket that was not opened`;
  }
  return depth !== 0 || open !== null ? 'a bracket or a string is not closed' : undefined;
}
