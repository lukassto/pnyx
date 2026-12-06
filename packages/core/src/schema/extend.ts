// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { z } from 'zod';
import { DEFAULTS } from '../config/defaults';
import { hasHiddenChars } from '../text/chars';
import { addCustom, localRef, slug } from './primitives';
import { color } from './values';

const X = DEFAULTS.extend;

/** The trust levels, from `strict` to `custom`. A higher level allows more extension. */
export const trustLevel = z.enum(X.trust);
/** One level of `trustLevel`. */
export type TrustLevel = z.output<typeof trustLevel>;

/** A class list such as `lead dark`. The names the renderer owns are refused. */
export const classList = z
  .string()
  .min(1)
  .max(DEFAULTS.text.label)
  .superRefine((value, ctx) => {
    const names = value.split(' ');
    if (names.length > X.maxClassNames || names.some((n) => !/^[a-z][a-z0-9-]{0,23}$/.test(n)))
      addCustom(ctx, 'E_SCHEMA_INVALID_FORMAT', {}, []);
    if (names.some((n) => X.reservedPrefixes.some((p) => n.startsWith(p))))
      addCustom(ctx, 'E_SCHEMA_RESERVED_NAME', { name: value });
  });

/** Token overrides for one slide. Finite and typed, so no free CSS gets in. */
export const slideStyle = z.strictObject({
  accent: color.optional(),
  bg: color.optional(),
  ink: color.optional(),
  muted: color.optional(),
  surface: color.optional(),
  align: z.enum(X.aligns).optional(),
  density: z.enum(X.densities).optional(),
});

/** A slide background: a named preset, a colour or an image. */
export type Background =
  | { kind: 'none' }
  | { kind: 'preset'; name: string }
  | { kind: 'color'; value: string }
  | { kind: 'image' | 'video'; src: string };

const isColor = (value: string): boolean => color.safeParse(value).success;

/** Reads `aurora`, `#112233`, `image:path` or `video:path`. Undefined means invalid. */
export function parseBackground(value: string): Background | undefined {
  if (value === 'none') return { kind: 'none' };
  if ((X.backgroundPresets as readonly string[]).includes(value))
    return { kind: 'preset', name: value };
  const media = /^(image|video):(.+)$/.exec(value);
  if (media !== null) {
    const src = media[2] ?? '';
    return localRef.safeParse(src).success
      ? { kind: media[1] as 'image' | 'video', src }
      : undefined;
  }
  return isColor(value) ? { kind: 'color', value } : undefined;
}

const backgroundValue = z
  .string()
  .min(1)
  .max(X.maxBackground)
  .superRefine((value, ctx) => {
    if (parseBackground(value) === undefined) addCustom(ctx, 'E_SCHEMA_BACKGROUND_INVALID');
  });

/** Fields that restyle a slide. They apply to following slides until changed, or to one slide. */
export const lookShape = {
  class: classList.optional(),
  style: slideStyle.optional(),
  background: backgroundValue.optional(),
  transition: z.enum(X.transitions).optional(),
  anim: slug.optional(),
  build: z.enum(X.buildModes).optional(),
  applies: z.enum(X.applies).optional(),
};

/** The fields that set the look of one slide or of the whole deck. */
export const LOOK_KEYS = ['class', 'style', 'background', 'transition', 'anim', 'build'] as const;

const text = z.string().min(1).max(X.maxCustomText);
const key = z.string().regex(/^[a-z][a-zA-Z0-9]{0,31}$/);
const customValue = z.union([
  text,
  z.array(text).max(X.maxCustomItems),
  z.array(z.record(key, text)).max(X.maxCustomItems),
]);

/** Raw HTML for the extended trust level. Sanitized at render time. */
export const htmlShape = {
  title: z.string().min(1).max(DEFAULTS.text.title).optional(),
  html: z.string().min(1).max(X.maxHtml),
};

/** A slide drawn by a project or theme layout. The layout declares the fields it accepts. */
export const customShape = {
  layout: slug,
  data: z
    .record(key, customValue)
    .superRefine((value, ctx) => {
      if (Object.keys(value).length > X.maxCustomKeys) addCustom(ctx, 'E_SCHEMA_DATA_INVALID');
    })
    .optional(),
};

/** Free text the person typed: several lines are fine, hidden and bidirectional characters are not. */
const freeText = (max: number): z.ZodString =>
  z
    .string()
    .min(1)
    .max(max)
    .superRefine((value, ctx) => {
      if (hasHiddenChars(value) || value.includes('\r')) addCustom(ctx, 'E_SCHEMA_FORBIDDEN_CHARS');
    });

/**
 * A short, optional description of what the deck is for. Used by the skill and by lint.
 * `request` and `look` hold what the person typed when they started the deck, for the agent to read.
 */
export const brief = z.strictObject({
  request: freeText(X.maxBriefRequest).optional(),
  look: freeText(X.maxBriefLook).optional(),
  thesis: z.string().min(1).max(X.maxBrandText).optional(),
  audience: z.string().min(1).max(X.maxBrandText).optional(),
  mustInclude: z.array(z.string().min(1).max(X.maxBrandText)).max(10).optional(),
  mustAvoid: z.array(z.string().min(1).max(X.maxBrandText)).max(10).optional(),
});
