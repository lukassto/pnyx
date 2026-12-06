// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { z } from 'zod';
import { boundsOf, defOf, unwrap } from './describe-shape';
import type { Bounds, Def } from './describe-shape';
import { WORD_LIMITS } from './primitives';

/** Sample values by field name. Names that are not listed get a short neutral text. */
const SAMPLE_BY_NAME: Readonly<Record<string, string>> = {
  title: 'Builds take four minutes',
  subtitle: 'What changed and why',
  text: 'One clear sentence',
  label: 'Build time',
  value: '92%',
  url: 'https://example.org',
  src: 'images/photo.png',
  alt: 'A short description of the image',
  language: 'ts',
  code: 'const total = 1 + 2;',
  caption: 'A short caption',
  author: 'Ada Example',
  date: 'May 2026',
  kicker: 'Overview',
  note: 'A short note',
  source: 'Example report',
  layout: 'my-layout',
  html: '<p>Example</p>',
};

/** Words and characters that fit a limit, so a sample never breaks the schema it comes from. */
function fitted(text: string, maxChars: number | undefined, maxWords: number | undefined): string {
  const words = text.split(' ').slice(0, maxWords ?? text.length);
  const joined = words.join(' ');
  return maxChars === undefined || joined.length <= maxChars
    ? joined
    : joined.slice(0, maxChars).trim();
}

type Sampler = (schema: z.ZodType, def: Def, bag: Bounds, name: string) => unknown;

const SAMPLERS: Readonly<Record<string, Sampler>> = {
  string: (schema, _def, bag, name) =>
    fitted(SAMPLE_BY_NAME[name] ?? 'Short text', bag.maximum, WORD_LIMITS.get(schema)),
  number: (_schema, _def, bag) => bag.minimum ?? 1,
  boolean: () => true,
  enum: (_schema, def) => Object.values(def.entries ?? {})[0],
  literal: (_schema, def) => def.values?.[0],
  array: (_schema, def, bag, name) => {
    const { element } = def;
    if (element === undefined) return [];
    return Array.from({ length: Math.max(bag.minimum ?? 1, 1) }, () => exampleOf(element, name));
  },
  object: (_schema, def) => {
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(def.shape ?? {}))
      if (unwrap(value) === value) out[key] = exampleOf(value, key);
    return out;
  },
  union: (_schema, def, _bag, name) =>
    def.options?.[0] === undefined ? '' : exampleOf(def.options[0], name),
};

/** A short valid sample of a schema. Only required fields are filled. */
export function exampleOf(schema: z.ZodType, name = ''): unknown {
  const inner = unwrap(schema);
  const def = defOf(inner);
  const sampler = SAMPLERS[def.type];
  return sampler === undefined ? {} : sampler(inner, def, boundsOf(inner), name);
}
