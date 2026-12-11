// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { GLOBAL_ATTRS, TAG_ATTRS } from './allowlist';
import { SVG_ATTRS } from './allowlist-svg';
import type { SanitizeProblem } from './types';
import {
  cleanClass,
  cleanHref,
  cleanId,
  cleanInt,
  cleanNum,
  cleanPaint,
  cleanPath,
  cleanSrc,
  cleanStyle,
  cleanText,
} from './values';
import type { Cleaned } from './values';

/** An attribute as read from the source, before any check. */
export interface RawAttr {
  readonly name: string;
  readonly value: string;
}

const esc = (value: string): string => value.replace(/[&<>"'`]/g, (c) => `&#${c.charCodeAt(0)};`);

const ENUMS: Readonly<Record<string, RegExp>> = {
  dir: /^(?:ltr|rtl|auto)$/,
  trigger: /^(?:enter|build|hover)$/,
  anim: /^[a-z][a-z0-9-]{0,31}$/,
  delay: /^\d{1,5}$/,
  build: /^\d{1,2}$/,
  from: /^-?\d{1,9}(?:\.\d{1,4})?$/,
  ease: /^(?:linear|ease-in|ease-out|ease-in-out)$/,
  morph: /^[a-z0-9]+(?:-[a-z0-9]+){0,15}$/,
};

const CLEANERS: Readonly<Record<string, (value: string) => Cleaned>> = {
  class: cleanClass,
  id: cleanId,
  href: cleanHref,
  src: cleanSrc,
  paint: cleanPaint,
  num: cleanNum,
  path: cleanPath,
  int: cleanInt,
  text: cleanText,
};

function clean(kind: string, value: string): Cleaned {
  const cleaner = CLEANERS[kind];
  if (cleaner !== undefined) return cleaner(value);
  return ENUMS[kind]?.test(value) === true ? { value } : { reason: 'value not allowed' };
}

interface Result {
  readonly text: string;
  readonly problems: SanitizeProblem[];
}

/** The attribute kind the allowlists give `name` on this element, with its SVG spelling. */
function allowedKind(
  tag: string,
  svg: boolean,
  name: string,
): { kind: string | undefined; spelling: string } {
  const svgAttr = svg ? SVG_ATTRS[name] : undefined;
  const kind = GLOBAL_ATTRS[name] ?? svgAttr?.[1] ?? (svg ? undefined : TAG_ATTRS[tag]?.[name]);
  return { kind, spelling: svgAttr?.[0] ?? name };
}

/** Checks the attributes of one element against the allowlists. Returns the attribute text. */
export function cleanAttributes(tag: string, svg: boolean, attrs: readonly RawAttr[]): Result {
  const problems: SanitizeProblem[] = [];
  const seen = new Set<string>();
  let text = '';
  const drop = (attr: string, reason: string): void => {
    problems.push({ code: 'E_TRUST_HTML_ATTR', params: { tag, attr, reason } });
  };
  const keepStyle = (value: string): void => {
    const style = cleanStyle(value);
    style.reasons.forEach((reason) => {
      problems.push({ code: 'E_TRUST_HTML_STYLE', params: { tag, reason } });
    });
    if (style.value !== '') text += ` style="${esc(style.value)}"`;
  };
  const keep = (name: string, value: string): void => {
    const { kind, spelling } = allowedKind(tag, svg, name);
    if (kind === undefined) {
      drop(name, 'attribute is not on the allowlist');
      return;
    }
    const cleaned = clean(kind, value);
    if ('reason' in cleaned) drop(name, cleaned.reason);
    else text += ` ${spelling}="${esc(cleaned.value)}"`;
  };
  for (const { name, value: raw } of attrs) {
    if (seen.has(name)) continue;
    seen.add(name);
    // The sanitizer sets rel on links itself.
    if (tag === 'a' && name === 'rel') continue;
    // The namespace of an inline svg is implied by the HTML parser, so dropping it changes nothing.
    if (tag === 'svg' && name === 'xmlns') continue;
    const value = raw.replace(/&amp;/g, '&');
    if (value.length > DEFAULTS.sanitize.maxAttrValue * 10) drop(name, 'value too long');
    else if (name === 'style') keepStyle(value);
    else keep(name, value);
  }
  if (tag === 'a') text += ' rel="noopener noreferrer"';
  return { text, problems };
}
