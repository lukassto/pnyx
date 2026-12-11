// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { z } from 'zod';
import { DEFAULTS } from '../config/defaults';
import { hasHiddenChars } from '../text/chars';
import { addCustom, localRef, slug } from './primitives';

const D = DEFAULTS.design;

/** Slide types a layer may name, kept here so this file does not import the slide union. */
const TYPE_NAME = /^[a-z]{2,12}$/;

const IMAGE_FILE = /\.(?:png|jpe?g|webp|gif|svg)$/i;

/** A picture file inside the deck or theme folder, by the same rules as every other image. */
const layerImage = localRef.superRefine((value, ctx) => {
  if (!IMAGE_FILE.test(value)) addCustom(ctx, 'E_SCHEMA_LAYER_IMAGE', { src: value });
});

const slideTypeName = z
  .string()
  .min(2)
  .max(12)
  .superRefine((value, ctx) => {
    if (!TYPE_NAME.test(value)) addCustom(ctx, 'E_SCHEMA_INVALID_SLUG');
  });

/** Where a layer shows: `all`, `content` (not title, section or closing) or a list of slide types. */
const layerOn = z.union([
  z.enum(['all', 'content']),
  slideTypeName,
  z.array(slideTypeName).min(1).max(D.maxLayerTypes),
]);

/**
 * One picture behind the content of a slide. Every value is a closed name or a clamped number, so
 * the renderer only writes numbers it formatted itself into the page.
 */
const layerItem = z.strictObject({
  image: layerImage,
  position: z.enum(D.layerPositions).optional(),
  /** Height in percent of the slide height. A `full` layer covers the slide and ignores it. */
  size: z.number().min(D.layerSize.min).max(D.layerSize.max).optional(),
  opacity: z.number().min(D.layerOpacity.min).max(D.layerOpacity.max).optional(),
  /** The side towards which the picture fades out. */
  fade: z.enum(D.layerFades).optional(),
  blur: z.number().int().min(0).max(D.maxBlurPx).optional(),
  /** A veil in the background colour over the picture, from 0 (none) to 0.9. */
  scrim: z.number().min(0).max(D.maxScrim).optional(),
  on: layerOn.optional(),
});

/** One layer, as written. */
export type LayerItem = z.output<typeof layerItem>;

/** The layers of a theme or of one slide. */
export const layerList = z.array(layerItem).min(1).max(D.maxLayers);

/** The layers field of a slide: its own list, or `none` to show no layer on that slide. */
export const slideLayers = z.union([z.literal('none'), layerList]);

const TOKEN = /\{([a-z]*)\}/g;

/** Checks a slide number format: only the known tokens, at least one number token, plain text. */
function checkNumberFormat(value: string, ctx: Parameters<typeof addCustom>[0]): void {
  const tokens = [...value.matchAll(TOKEN)].map((m) => m[1] ?? '');
  const rest = value.replace(TOKEN, '');
  const known = tokens.every((t) => (D.slideNumberTokens as readonly string[]).includes(t));
  const hasNumber = tokens.some((t) => t === 'n' || t === 'nn');
  const bad =
    !known ||
    !hasNumber ||
    /[{}<>\n\r\t]/.test(rest) ||
    hasHiddenChars(value) ||
    rest.includes('`') ||
    rest.includes('*');
  if (bad)
    addCustom(ctx, 'E_SCHEMA_SLIDE_NUMBER_FORMAT', { tokens: D.slideNumberTokens.join(', ') });
}

/** `true` for the default format, `false` to switch it off, or a format such as `{n} / {total}`. */
const slideNumber = z.union([
  z.boolean(),
  z.string().min(1).max(D.maxSlideNumber).superRefine(checkNumberFormat),
]);

/** The fields of the slide number and the progress bar that a deck may set. */
export const numberFields = {
  slideNumber: slideNumber.optional(),
  progress: z.enum(D.progressStyles).optional(),
};

/** The same fields in a theme, with where they sit and how thick the bar is. */
export const themeNumberFields = {
  ...numberFields,
  slideNumberPosition: z.enum(D.slideNumberPositions).optional(),
  progressPosition: z.enum(D.progressPositions).optional(),
  progressSize: z.number().int().min(D.progressSize.min).max(D.progressSize.max).optional(),
};

/**
 * Motion defaults of a theme. Each one only replaces today's default: `enter` the entrance preset
 * of layout elements, `stagger` and `duration` in ms, `transition` between slides.
 */
export const themeMotion = z.strictObject({
  transition: z.enum(D.transitions).optional(),
  enter: slug.optional(),
  stagger: z.number().int().min(D.stagger.min).max(D.stagger.max).optional(),
  duration: z.number().int().min(D.duration.min).max(D.duration.max).optional(),
});

/** Theme motion as written. */
export type ThemeMotion = z.output<typeof themeMotion>;

/** Reports a slide type in `on` that does not exist, so a typo cannot hide a layer for good. */
export function checkLayerOn(
  value: readonly LayerItem[] | 'none' | undefined,
  known: readonly string[],
  ctx: Parameters<typeof addCustom>[0],
): void {
  if (value === undefined || value === 'none') return;
  value.forEach((layer, index) => {
    const names = typeof layer.on === 'string' ? [layer.on] : (layer.on ?? []);
    for (const name of names) {
      if (name === 'all' || name === 'content' || known.includes(name)) continue;
      addCustom(ctx, 'E_SCHEMA_LAYER_TYPE', { name, types: known.join(', ') }, [index, 'on']);
    }
  });
}

/** Whether a layer shows on a slide of this type. */
export function layerShowsOn(on: LayerItem['on'], type: string): boolean {
  if (on === undefined || on === 'all') return true;
  if (on === 'content') return !(D.nonContentTypes as readonly string[]).includes(type);
  return typeof on === 'string' ? on === type : on.includes(type);
}

/** The text of a slide number for slide `n` (1-based) of `total`. */
export function formatSlideNumber(format: string, n: number, total: number): string {
  return format
    .replace(/\{nn\}/g, String(n).padStart(2, '0'))
    .replace(/\{n\}/g, String(n))
    .replace(/\{total\}/g, String(total));
}
