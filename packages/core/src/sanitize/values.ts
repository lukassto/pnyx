// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { hasHiddenChars } from '../text/chars';
import { isLocalRef, isSafeUrl } from '../text/url';
import { STYLE_PROPERTIES } from './allowlist-style';
import { openDeclaration } from './style-open';

const X = DEFAULTS.extend;
const S = DEFAULTS.sanitize;

/** Why a value was refused, or the cleaned value. */
export type Cleaned = { value: string } | { reason: string };

const NAME = /^[A-Za-z_][\w-]{0,47}$/;
/** Public hooks such as `pnx-heading` pass, every other `pnx-` and `s-` name is reserved. */
const reserved = (name: string): boolean =>
  !(X.publicClasses as readonly string[]).includes(name) &&
  X.reservedPrefixes.some((p) => name.startsWith(p));

/** Keeps the class names that are plain and not reserved. */
export function cleanClass(value: string): Cleaned {
  const names = value.split(/\s+/).filter((n) => n !== '');
  const kept = names.filter((n) => NAME.test(n) && !reserved(n));
  return kept.length === 0
    ? { reason: 'no usable class name, pnx- and s- are reserved' }
    : { value: kept.join(' ') };
}

/** An id that is plain and not reserved. */
export function cleanId(value: string): Cleaned {
  return NAME.test(value) && !reserved(value) ? { value } : { reason: 'invalid or reserved id' };
}

/** A link target: https, mailto, a fragment or a relative path. */
export function cleanHref(value: string): Cleaned {
  if (value.startsWith('#') && /^#[\w-]{1,48}$/.test(value)) return { value };
  return isSafeUrl(value)
    ? { value }
    : { reason: 'only https, mailto and relative links are allowed' };
}

const RASTER = /^data:image\/(?:png|jpeg|gif|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

/** An image source: a relative path or a raster data image. */
export function cleanSrc(value: string): Cleaned {
  if (isLocalRef(value) || RASTER.test(value)) return { value };
  return { reason: 'images must come from the deck folder or be a base64 raster data URI' };
}

/** A paint is a colour word, a hex or functional colour, `currentColor` or `url(#local)`. */
const PAINT =
  /^(?:none|currentColor|transparent|[a-zA-Z]{3,20}|#[0-9a-fA-F]{3,8}|(?:rgb|hsl)a?\([\d\s.,%/-]{1,40}\)|url\(#[\w-]{1,48}\))$/;
export const cleanPaint = (value: string): Cleaned =>
  PAINT.test(value) ? { value } : { reason: 'not a plain colour or local url(#id)' };

const NUMBERISH = /^[\w\s.,#%()+-]{0,200}$/;
/** A numeric SVG value such as `12`, `50%` or `0 0 10 10`: no letters that could form a script or URL. */
export const cleanNum = (value: string): Cleaned =>
  NUMBERISH.test(value) && !/(?:javascript|url|expression)/i.test(value)
    ? { value }
    : { reason: 'unexpected characters' };

/** SVG path data. */
export const cleanPath = (value: string): Cleaned =>
  /^[MmLlHhVvCcSsQqTtAaZz\d\s.,eE+-]{0,4000}$/.test(value) ? { value } : { reason: 'not a path' };

/** Plain attribute text without hidden characters, cut to the limit. */
export const cleanText = (value: string): Cleaned =>
  hasHiddenChars(value)
    ? { reason: 'hidden characters' }
    : { value: value.slice(0, S.maxAttrValue) };

/** A whole number of up to four digits. */
export const cleanInt = (value: string): Cleaned =>
  /^\d{1,4}$/.test(value) ? { value } : { reason: 'not a whole number' };

/** Values of a CSS declaration. Whitelist of characters, no url(), no escapes, no comments. */
const VALUE_CHARS = /^[a-zA-Z0-9\s#%.,()+\-*/!_:]{1,200}$/;
const FUNCTIONS = /([a-zA-Z-]+)\(/g;
const ALLOWED_FUNCTIONS = new Set([
  'rgb',
  'rgba',
  'hsl',
  'hsla',
  'calc',
  'var',
  'min',
  'max',
  'clamp',
  'linear-gradient',
  'radial-gradient',
  'translate',
  'translatex',
  'translatey',
  'scale',
  'rotate',
  'blur',
  'brightness',
  'contrast',
  'saturate',
  'grayscale',
  'drop-shadow',
  'repeat',
  'minmax',
  'color-mix',
  'hue-rotate',
  'sepia',
  'invert',
  'opacity',
  'skew',
  'translate3d',
  'scale3d',
  'inset',
  'circle',
  'ellipse',
  'polygon',
]);

function cleanDeclarationValue(value: string): Cleaned {
  if (!VALUE_CHARS.test(value)) return { reason: 'unsupported characters in the value' };
  for (const match of value.matchAll(FUNCTIONS)) {
    if (!ALLOWED_FUNCTIONS.has((match[1] ?? '').toLowerCase()))
      return { reason: `function ${match[1] ?? ''}() is not allowed` };
  }
  if (/var\(\s*(?!--)/.test(value)) return { reason: 'var() takes a custom property' };
  return { value: value.trim() };
}

/** The kept declarations and the reasons the others were dropped. */
export interface StyleResult {
  value: string;
  reasons: string[];
}

/** Keeps the declarations of an inline style whose property and value pass the allowlists. */
export function cleanStyle(value: string): StyleResult {
  const reasons: string[] = [];
  const kept: string[] = [];
  const parts = value
    .split(';')
    .filter((p) => p.trim() !== '')
    .slice(0, S.maxStyleDeclarations);
  for (const part of parts) {
    const colon = part.indexOf(':');
    const prop = (colon < 0 ? part : part.slice(0, colon)).trim().toLowerCase();
    const custom = /^--pnx-[a-z0-9-]{1,32}$/.test(prop);
    const open = colon < 0 ? undefined : openDeclaration(prop, part.slice(colon + 1));
    if (open !== undefined) {
      if ('reason' in open) reasons.push(`${prop}: ${open.reason}`);
      else kept.push(`${prop}:${open.value}`);
      continue;
    }
    if (colon < 0 || (!STYLE_PROPERTIES.has(prop) && !custom)) {
      reasons.push(`property ${prop} is not allowed`);
      continue;
    }
    const cleaned = cleanDeclarationValue(part.slice(colon + 1));
    if ('reason' in cleaned) reasons.push(`${prop}: ${cleaned.reason}`);
    else kept.push(`${prop}:${cleaned.value}`);
  }
  return { value: kept.join(';'), reasons };
}
