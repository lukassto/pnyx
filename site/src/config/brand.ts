import { LOOK_BRAND_BACKGROUND, LOOK_EXAMPLE_COLOUR } from './generated.ts';

/**
 * The logo lives in `assets/logo` (final files from the brand work). The header lockup inlines
 * `logo-currentcolor.svg`, so the mark follows the text colour: black on light, white on dark.
 * The icons and the social preview are copied into public/ by scripts/copy-brand.mjs.
 */
export const BRAND_DIR = 'assets/logo';
export const LOCKUP_FILE = 'logo-currentcolor.svg';
/** viewBox size of the lockup. */
export const LOCKUP = { width: 309.16, height: 110.36 } as const;

/** Facts about the social preview PNG; tests read the real file and compare. */
export const SOCIAL_CARD = { file: 'social-preview.png', width: 1280, height: 640 } as const;
export const MANIFEST_FILE = 'site.webmanifest';
/** Background of the manifest and the dark theme colour. */
export const BRAND_BACKGROUND = LOOK_BRAND_BACKGROUND;
/** A valid colour the theme lab names in its hint when a typed value is not one. */
export const EXAMPLE_COLOUR = LOOK_EXAMPLE_COLOUR;
