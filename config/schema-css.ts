// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// The schema of the `css` section of config/theme.yaml: the colour tokens of the speaker page and the
// deck chrome. Kept apart from schema.ts for its size. The generator turns it into
// packages/runtime/css/tokens.css.
import { z } from 'zod';

const tokenName = z.string().regex(/^[a-z][a-z0-9-]*$/);
// A CSS value: no declaration or block delimiters, so one token cannot open another rule.
const cssValue = z
  .string()
  .min(1)
  .max(160)
  .regex(/^[^;{}<>@]+$/);
const deckVar = z.string().regex(/^--pnx-[a-z][a-z0-9-]*$/);

/** Every colour token that has one value per scheme. A new scheme needs exactly these. */
export const SCHEME_TOKENS = [
  'bg',
  'bg-alt',
  'surface',
  'text',
  'muted',
  'dim',
  'border',
  'success',
  'danger',
  'accent',
  'accent-alt',
  'shadow',
  'overlay',
  'cue-do',
  'cue-ask',
  'cue-point',
  'cue-pause',
  'cue-demo',
] as const;
/** The tokens that the deck theme can supply, so `auto` follows the deck. The cue colours are the chrome's own. */
export const DECK_TOKENS = SCHEME_TOKENS.filter(
  (key) => key !== 'shadow' && key !== 'overlay' && !key.startsWith('cue-'),
);

const schemeValues = z.strictObject(
  Object.fromEntries(SCHEME_TOKENS.map((key) => [key, cssValue])) as Record<
    (typeof SCHEME_TOKENS)[number],
    typeof cssValue
  >,
);
const follow = z.strictObject(
  Object.fromEntries(DECK_TOKENS.map((key) => [key, deckVar])) as Record<
    (typeof DECK_TOKENS)[number],
    typeof deckVar
  >,
);

/** Every token a theme of the speaker page interface sets. A new theme needs exactly these. */
export const UI_THEME_TOKENS = [
  'bg-0',
  'bg-1',
  'bg-2',
  'bg-3',
  'line-1',
  'line-2',
  'text-1',
  'text-2',
  'text-3',
  'shadow',
  'hi',
  'slide-bg',
  'accent-l',
  'cue-l',
  'scheme',
] as const;
const uiTheme = z.strictObject(
  Object.fromEntries(UI_THEME_TOKENS.map((key) => [key, cssValue])) as Record<
    (typeof UI_THEME_TOKENS)[number],
    typeof cssValue
  >,
);

export const CssSchema = z.strictObject({
  chrome: z.strictObject({
    // Palette steps. Only the fixed and scheme tokens below refer to them.
    tones: z.record(tokenName, cssValue),
    // Roles that look the same in every scheme: blackout screen, mark colours, pointer tones.
    fixed: z.record(tokenName, cssValue),
    // The deck variable that `auto` reads for each token, with the scheme value as fallback.
    follow,
    // Tokens that read the deck variable in every scheme, because the deck owns its accent.
    followAlways: z.array(z.enum(DECK_TOKENS)),
    schemes: z.strictObject({
      // Values of `auto` without deck variables, in a dark setting (the default).
      fallback: schemeValues,
      light: schemeValues,
      dark: schemeValues,
    }),
    // Skins of the speaker page: every scheme token, set on top of any appearance.
    skins: z.record(tokenName, schemeValues),
  }),
  // The speaker page interface: fixed colours and one block per theme.
  ui: z.strictObject({
    fixed: z.record(tokenName, cssValue),
    themes: z.strictObject({ graphite: uiTheme, midnight: uiTheme, paper: uiTheme }),
  }),
});
