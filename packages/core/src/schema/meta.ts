// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { z } from 'zod';
import { DEFAULTS } from '../config/defaults';
import { isLocalRef } from '../text/url';
import { numberFields } from './design';
import { brief, trustLevel } from './extend';
import { addCustom, inline, localRef, plain } from './primitives';

const PLAIN_NAME = /^[A-Za-z][A-Za-z0-9_-]*$/;

/** A theme is either a built-in name or a local theme.pnyx file. */
export const themeRef = z
  .string()
  .min(1)
  .max(DEFAULTS.text.path)
  .superRefine((value, ctx) => {
    const builtIn = (DEFAULTS.theme.builtIn as readonly string[]).includes(value);
    const file = /\.(ya?ml|pnyx)$/.test(value) && isLocalRef(value);
    if (builtIn || file) return;
    // A plain word is a name that does not exist, not an unsafe path.
    if (PLAIN_NAME.test(value))
      addCustom(ctx, 'E_THEME_UNKNOWN', {
        name: value,
        themes: DEFAULTS.theme.builtIn.join(', '),
      });
    else addCustom(ctx, 'E_SCHEMA_UNSAFE_PATH');
  });

const brandSchema = z.strictObject({
  name: plain(DEFAULTS.text.label).optional(),
  logo: localRef.optional(),
  footer: inline(DEFAULTS.text.meta).optional(),
  ...numberFields,
});

const timingDefaultsSchema = z.strictObject({
  /** Seconds assumed for a slide that has no timing of its own. */
  defaultSeconds: z
    .number()
    .int()
    .min(DEFAULTS.slide.minTimingSeconds)
    .max(DEFAULTS.slide.maxTimingSeconds)
    .optional(),
  /** Share of the planned duration the timings may differ by before a warning. */
  tolerance: z.number().min(0).max(1).optional(),
});

/** The arrangements of the speaker page a deck may suggest. The speaker page adds `custom` for its own. */
const PRESENTER_LAYOUTS = [
  'notes-first',
  'mark',
  'balanced',
  'stage',
  'notes',
  'preview',
  'next',
  'notes-only',
] as const;

/** What the deck suggests for the speaker page. A choice the presenter stored always wins. */
const presenterSchema = z.strictObject({
  layout: z.enum(PRESENTER_LAYOUTS).optional(),
  side: z.enum(['left', 'right']).optional(),
  /** Notes text size in rem, the range of the notes size setting. */
  notesSize: z.number().min(0.9).max(3.5).optional(),
});

/** Deck frontmatter. The key order is the canonical order in deck.md. */
export const DeckMetaSchema = z.strictObject({
  schemaVersion: z.number().int().min(1).default(DEFAULTS.deck.schemaVersion),
  title: inline(DEFAULTS.text.title, DEFAULTS.words.title),
  lang: z
    .string()
    .regex(/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/)
    .default(DEFAULTS.deck.lang),
  duration: z.number().int().min(1).max(DEFAULTS.deck.maxDurationMinutes).optional(),
  theme: themeRef.optional(),
  /** The stage shape of this deck. It wins over the theme, a render option wins over it. */
  aspect: z.enum(DEFAULTS.theme.aspectRatios).optional(),
  /** How dense the fill stage is: `roomy` for a large room, `compact` for a dense screen. */
  density: z.enum(DEFAULTS.theme.stageDensities).optional(),
  /** Text and layout size on the fill stage. It wins over `density`, the config wins over it. */
  typeScale: z
    .number()
    .min(DEFAULTS.theme.typeScale.min)
    .max(DEFAULTS.theme.typeScale.max)
    .optional(),
  brand: brandSchema.optional(),
  timing: timingDefaultsSchema.optional(),
  presenter: presenterSchema.optional(),
  /** Missing means `strict`. See the trust levels page. */
  trust: trustLevel.optional(),
  brief: brief.optional(),
});

/** Deck frontmatter after defaults. */
export type DeckMeta = z.output<typeof DeckMetaSchema>;
/** Deck frontmatter as written. */
export type DeckMetaInput = z.input<typeof DeckMetaSchema>;
