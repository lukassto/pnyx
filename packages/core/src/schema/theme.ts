// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { z } from 'zod';
import { DEFAULTS } from '../config/defaults';
import { checkLayerOn, layerList, themeMotion, themeNumberFields } from './design';
import { inline, localRef, slug } from './primitives';
import { SLIDE_TYPES } from './slide';
import { color, fontName, length } from './values';

export { color };

const colorKeys = [
  'bg',
  'bgAlt',
  'surface',
  'ink',
  'muted',
  'dim',
  'accent',
  'accentAlt',
  'good',
  'bad',
  'line',
] as const;
const colorShape = Object.fromEntries(colorKeys.map((key) => [key, color])) as Record<
  (typeof colorKeys)[number],
  typeof color
>;
/** The colour names a theme sets. */
export const THEME_COLOR_KEYS: readonly string[] = colorKeys;

/** `cyrillicFallback` is the family used for Cyrillic glyphs when `family` has none. */
const role = z.strictObject({
  family: fontName,
  fallback: z.enum(['sans-serif', 'serif', 'monospace']),
  cyrillicFallback: fontName,
});

const fontFile = z.strictObject({
  family: fontName,
  src: localRef,
  subsets: z
    .array(z.enum(['latin', 'cyrillic']))
    .min(1)
    .max(2)
    .optional(),
  weight: z.number().int().min(100).max(900).multipleOf(100).optional(),
  style: z.enum(['normal', 'italic']).optional(),
});

const scale = z.number().min(DEFAULTS.theme.minScale).max(DEFAULTS.theme.maxScale);

const layoutOptions = z.strictObject({
  align: z.enum(['left', 'center']).optional(),
  density: z.enum(['compact', 'comfortable', 'spacious']).optional(),
  accent: z.boolean().optional(),
});

const layoutShape = Object.fromEntries(SLIDE_TYPES.map((type) => [type, layoutOptions.optional()]));

/** A theme.pnyx file. Every value is validated, so nothing unchecked reaches generated CSS. */
export const ThemeSchema = z.strictObject({
  name: slug,
  label: inline(DEFAULTS.text.label).optional(),
  mode: z.enum(['light', 'dark']),
  aspect: z.enum(DEFAULTS.theme.aspectRatios).default('fill'),
  /** Text and layout size on the fill stage, 1 by default. A deck's `density` or `typeScale` wins. */
  typeScale: z
    .number()
    .min(DEFAULTS.theme.typeScale.min)
    .max(DEFAULTS.theme.typeScale.max)
    .optional(),
  colors: z.strictObject(colorShape),
  colorsAlt: z.strictObject(colorShape).partial().optional(),
  fonts: z.strictObject({ body: role, heading: role, mono: role }),
  fontFiles: z.array(fontFile).max(DEFAULTS.theme.maxFontFiles).optional(),
  scale: z.strictObject({ title: scale, body: scale, notes: scale.optional() }),
  radius: z.strictObject({ card: length, image: length.optional(), button: length.optional() }),
  spacing: z.strictObject({ gap: length, padding: length }).optional(),
  brand: z
    .strictObject({
      logo: localRef.optional(),
      logoPosition: z.enum(['top-left', 'top-right', 'bottom-left', 'bottom-right']).optional(),
      footer: inline(DEFAULTS.text.meta).optional(),
      ...themeNumberFields,
    })
    .optional(),
  layouts: z.strictObject(layoutShape).optional(),
  /** Pictures behind the content of every slide, filtered by slide type with `on`. */
  layers: layerList
    .superRefine((value, ctx) => {
      checkLayerOn(value, SLIDE_TYPES, ctx);
    })
    .optional(),
  motion: themeMotion.optional(),
});

/** A theme: colours, fonts and the aspect ratio. */
export type Theme = z.output<typeof ThemeSchema>;
