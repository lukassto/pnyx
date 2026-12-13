// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { IMPORT_LIMITS as L } from './limits';

/** An `<img>` of the page. Only its words and its source are read, the picture is not fetched here. */
export interface ImageRef {
  readonly src: string;
  /** Class names, id, alt text and file name: the words that say what the picture is for. */
  readonly hint: string;
  readonly classes: readonly string[];
}

/** What the static read of a page found. Scripts are counted, never read. */
export interface PageScan {
  /** Text of the `<style>` elements, in page order. */
  readonly styles: string[];
  /** `href` of `<link rel="stylesheet">`, local or not. */
  readonly stylesheets: string[];
  readonly images: ImageRef[];
  /** The `style` attribute of `<html>` and `<body>`, as the body of a rule each. */
  readonly rootStyles: Record<string, string>;
  readonly ignored: { scripts: number; handlers: number; frames: number };
}

const NAME_END = /[\s/>]/;

const isSpace = (c: string): boolean => /\s/.test(c);

/** Reads an attribute value at `from`: quoted, bare or absent. Returns it and the index after it. */
function readValue(html: string, from: number): { value: string; end: number } {
  let i = from;
  while (isSpace(html.charAt(i))) i++;
  if (html.charAt(i) !== '=') return { value: '', end: from };
  i++;
  while (isSpace(html.charAt(i))) i++;
  const q = html.charAt(i);
  if (q === '"' || q === "'") {
    const close = html.indexOf(q, i + 1);
    const stop = close < 0 ? html.length : close;
    return { value: html.slice(i + 1, stop), end: stop + 1 };
  }
  let j = i;
  while (j < html.length && !/[\s>]/.test(html.charAt(j))) j++;
  return { value: html.slice(i, j), end: j };
}

/** Reads the attributes of one start tag from `from`. Returns them and the index after `>`. */
function readAttrs(html: string, from: number): { attrs: Map<string, string>; end: number } {
  const attrs = new Map<string, string>();
  let i = from;
  while (i < html.length && html.charAt(i) !== '>') {
    if (/[\s/]/.test(html.charAt(i))) {
      i++;
      continue;
    }
    let j = i;
    while (j < html.length && !/[\s=/>]/.test(html.charAt(j))) j++;
    const name = html.slice(i, j).toLowerCase();
    const { value, end } = readValue(html, j);
    i = end;
    if (name !== '' && attrs.size < L.maxAttributes && !attrs.has(name)) attrs.set(name, value);
  }
  return { attrs, end: i + 1 };
}

/** Index after the end tag `</name`, case-insensitive, or the end of the page when it is missing. */
function skipRaw(
  lower: string,
  name: string,
  from: number,
): { body: [number, number]; next: number } {
  const close = lower.indexOf(`</${name}`, from);
  if (close < 0) return { body: [from, lower.length], next: lower.length };
  const gt = lower.indexOf('>', close);
  return { body: [from, close], next: gt < 0 ? lower.length : gt + 1 };
}

const hintOf = (attrs: Map<string, string>): string =>
  [attrs.get('class'), attrs.get('id'), attrs.get('alt'), attrs.get('src')].join(' ');

const RAW = new Set(['script', 'style', 'textarea', 'title']);
const FRAMES = new Set(['iframe', 'object', 'embed']);

/** Files what one start tag tells: stylesheet links, pictures, frames and the style of the root. */
function file(scan: PageScan, name: string, attrs: Map<string, string>): void {
  if (name === 'link') {
    const rel = (attrs.get('rel') ?? '').toLowerCase().split(/\s+/);
    const href = attrs.get('href');
    if (rel.includes('stylesheet') && href !== undefined) scan.stylesheets.push(href);
  } else if (name === 'img') {
    const src = attrs.get('src');
    if (src !== undefined)
      scan.images.push({
        src,
        hint: hintOf(attrs),
        classes: (attrs.get('class') ?? '').split(/\s+/).filter((c) => c !== ''),
      });
  } else if (FRAMES.has(name)) scan.ignored.frames++;
  else if ((name === 'html' || name === 'body') && attrs.has('style'))
    scan.rootStyles[name] = attrs.get('style') ?? '';
}

/**
 * Walks the page once, in linear time. It collects styles, stylesheet links and pictures, and
 * counts what it must not use: script elements, inline handlers and frames. Nothing is executed.
 */
export function scanPage(html: string): PageScan {
  const lower = html.toLowerCase();
  const scan: PageScan = {
    styles: [],
    stylesheets: [],
    images: [],
    rootStyles: {},
    ignored: { scripts: 0, handlers: 0, frames: 0 },
  };
  let i = 0;
  while (i < html.length) {
    const lt = html.indexOf('<', i);
    if (lt < 0) break;
    let j = lt + 1;
    while (j < html.length && !NAME_END.test(html.charAt(j))) j++;
    const name = lower.slice(lt + 1, j);
    if (lower.startsWith('<!--', lt) || !/^[a-z][a-z0-9-]*$/.test(name)) {
      const stop = lower.startsWith('<!--', lt)
        ? html.indexOf('-->', lt + 4)
        : html.indexOf('>', lt);
      i = stop < 0 ? html.length : stop + (lower.startsWith('<!--', lt) ? 3 : 1);
      continue;
    }
    const { attrs, end } = readAttrs(html, j);
    for (const key of attrs.keys()) if (key.startsWith('on')) scan.ignored.handlers++;
    i = end;
    if (RAW.has(name)) {
      const raw = skipRaw(lower, name, i);
      if (name === 'script') scan.ignored.scripts++;
      if (name === 'style') scan.styles.push(html.slice(raw.body[0], raw.body[1]));
      i = raw.next;
    } else file(scan, name, attrs);
  }
  return scan;
}
