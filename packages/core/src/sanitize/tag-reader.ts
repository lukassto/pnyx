// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { RawAttr } from './attrs';

/** A start tag as read from the source. */
export interface OpenTag {
  readonly name: string;
  readonly attrs: RawAttr[];
  readonly selfClosing: boolean;
  /** Index after the closing `>`, or -1 when the tag never ends. */
  readonly end: number;
}

interface AttrRead {
  readonly attr: RawAttr;
  readonly next: number;
}

const skipSpaces = (src: string, from: number): number => {
  let i = from;
  while (/\s/.test(src.charAt(i))) i += 1;
  return i;
};

const skipWhile = (src: string, from: number, stop: RegExp): number => {
  let i = from;
  while (i < src.length && !stop.test(src.charAt(i))) i += 1;
  return i;
};

/** Reads the value after `=`, quoted or bare. Undefined when a quote never closes. */
function readValue(src: string, from: number): { value: string; next: number } | undefined {
  const i = skipSpaces(src, from);
  const quote = src.charAt(i);
  if (quote === '"' || quote === "'") {
    const close = src.indexOf(quote, i + 1);
    return close < 0 ? undefined : { value: src.slice(i + 1, close), next: close + 1 };
  }
  const end = skipWhile(src, i, /[\s>]/);
  return { value: src.slice(i, end), next: end };
}

/** Reads one `name`, `name=value` pair. Undefined when its quoted value never closes. */
function readAttribute(src: string, start: number): AttrRead | undefined {
  const nameEnd = skipWhile(src, start, /[\s=/>]/);
  const name = src.slice(start, nameEnd).toLowerCase();
  const i = skipSpaces(src, nameEnd);
  if (src.charAt(i) !== '=') return { attr: { name, value: '' }, next: i };
  const read = readValue(src, i + 1);
  return read === undefined ? undefined : { attr: { name, value: read.value }, next: read.next };
}

/** Reads `name attr="v" attr=v attr>` the way a browser tokenizer does, quotes included. */
export function readTag(src: string, start: number): OpenTag {
  const nameEnd = skipWhile(src, start + 1, /[^A-Za-z0-9:-]/);
  const name = src.slice(start + 1, nameEnd).toLowerCase();
  const attrs: RawAttr[] = [];
  let selfClosing = false;
  let i = nameEnd;
  while (i < src.length) {
    const char = src.charAt(i);
    if (char === '>') return { name, attrs, selfClosing, end: i + 1 };
    if (/[\s/]/.test(char)) {
      selfClosing = char === '/';
      i += 1;
      continue;
    }
    selfClosing = false;
    const read = readAttribute(src, i);
    if (read === undefined) break;
    attrs.push(read.attr);
    i = read.next;
  }
  return { name, attrs, selfClosing, end: -1 };
}

/** The index after the end tag that closes a removed element, or the end of the input. */
export function skipElement(src: string, from: number, name: string): number {
  const close = new RegExp(`</${name.replace(/[^a-z0-9]/g, '')}[\\s/>]`, 'i').exec(src.slice(from));
  if (close === null) return src.length;
  return indexAfter(src, '>', from + close.index);
}

/** The index after the next `needle` at or after `from`, or the end of the input. */
export function indexAfter(src: string, needle: string, from: number): number {
  const at = src.indexOf(needle, from);
  return at < 0 ? src.length : at + needle.length;
}

/** The lower-case name of the end tag that starts at `lt` (`</name ...>`). */
export function endTagName(src: string, lt: number): string {
  const end = src.indexOf('>', lt);
  const body = src.slice(lt + 2, end < 0 ? src.length : end);
  return body.trim().split(/[\s/]/)[0]?.toLowerCase() ?? '';
}
