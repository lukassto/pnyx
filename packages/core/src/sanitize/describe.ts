// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { OPEN_STYLE_RULES } from './style-open';
import { DEFAULTS } from '../config/defaults';
import { DROP_WITH_CONTENT, GLOBAL_ATTRS, HTML_TAGS, SVG_TAGS, TAG_ATTRS } from './allowlist';
import type { Kind } from './allowlist';
import { STYLE_PROPERTIES } from './allowlist-style';
import { SVG_ATTRS } from './allowlist-svg';

/** What an attribute of the allowlist accepts, in words. */
const KIND_WORDS: Readonly<Record<Kind, string>> = {
  class: 'plain class names, none that start with pnx- or s- (the public hooks excepted)',
  id: 'a plain id, not starting with pnx- or s-',
  style: 'declarations of the style property list, never url()',
  href: 'https, mailto, a fragment or a relative path',
  src: 'a relative path or a base64 raster data image',
  text: 'plain text without hidden characters',
  dir: 'ltr, rtl or auto',
  int: 'a whole number of up to four digits',
  anim: 'a preset name',
  delay: 'whole milliseconds, up to five digits',
  trigger: 'enter, build or hover',
  build: 'a build step, one or two digits',
  paint: 'a colour, none, currentColor or a local url(#id)',
  path: 'SVG path data',
  num: 'numbers, units and separators only',
  from: 'a number with up to four decimals',
  ease: 'linear, ease-in, ease-out or ease-in-out',
  morph: 'a lower-case slug that names the element for the morph transition',
};

/** The allowlists and limits of the HTML sanitizer, as data for the reference page. */
export interface SanitizerReference {
  readonly htmlTags: readonly string[];
  readonly svgTags: readonly string[];
  /** Tags that are removed together with everything inside them. */
  readonly droppedWithContent: readonly string[];
  readonly globalAttributes: readonly { readonly name: string; readonly accepts: string }[];
  readonly tagAttributes: readonly {
    readonly tag: string;
    readonly name: string;
    readonly accepts: string;
  }[];
  readonly svgAttributes: readonly { readonly name: string; readonly accepts: string }[];
  readonly styleProperties: readonly string[];
  /** Properties with a value rule of their own: author custom properties, motion paths, position. */
  readonly openStyle: readonly { readonly property: string; readonly accepts: string }[];
  readonly limits: {
    readonly maxInput: number;
    readonly maxDepth: number;
    readonly maxAttrValue: number;
    readonly maxStyleDeclarations: number;
    readonly maxHtml: number;
  };
}

const sorted = (items: Iterable<string>): string[] => [...items].sort();

/** The sanitizer's allowlists read from the tables the sanitizer itself uses, so docs cannot drift. */
export function describeSanitizer(): SanitizerReference {
  const S = DEFAULTS.sanitize;
  return {
    htmlTags: [...HTML_TAGS],
    svgTags: Object.values(SVG_TAGS),
    droppedWithContent: sorted(DROP_WITH_CONTENT),
    globalAttributes: Object.entries(GLOBAL_ATTRS).map(([name, kind]) => ({
      name,
      accepts: KIND_WORDS[kind],
    })),
    tagAttributes: Object.entries(TAG_ATTRS).flatMap(([tag, attrs]) =>
      Object.entries(attrs).map(([name, kind]) => ({ tag, name, accepts: KIND_WORDS[kind] })),
    ),
    svgAttributes: Object.values(SVG_ATTRS).map(([name, kind]) => ({
      name,
      accepts: KIND_WORDS[kind],
    })),
    styleProperties: [...STYLE_PROPERTIES],
    openStyle: OPEN_STYLE_RULES,
    limits: {
      maxInput: S.maxInput,
      maxDepth: S.maxDepth,
      maxAttrValue: S.maxAttrValue,
      maxStyleDeclarations: S.maxStyleDeclarations,
      maxHtml: DEFAULTS.extend.maxHtml,
    },
  };
}
