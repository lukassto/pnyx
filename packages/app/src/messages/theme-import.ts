// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { fill } from './fill';
import type { Params } from './fill';

/** The lines of the import report. Each one says what happened to one part of the page. */
const NOTES = {
  colorVar: 'from the custom property {from}: {value}',
  colorRule: 'from the rule {from}: {value}',
  colorBackground: 'from the background of {from}: {value}',
  colorGradient:
    'the background is a gradient, its first colour {value} is used and the gradient is a layer',
  colorSalient: 'one of the saturated colours the page uses most: {value}',
  colorDerived: 'not named in the page, derived from the colours around it: {value}',
  colorKept: 'not found in the page, kept from the theme {theme}: {value}',
  colorContrast: 'moved towards the text colour to reach the contrast target: {before} to {value}',
  colorAlpha: 'a transparent colour laid over the background: {value}',
  colorUnsupported:
    '{count} colours use a syntax the theme cannot take, such as oklch or color-mix, and were skipped',
  mode: 'the background is {mode}',
  fontExact: '{named} is a bundled family',
  fontClass: '{named} cannot be bundled, the {kind} family {family} stands in for it',
  fontBody: 'no heading font found, the body font {family} is used',
  fontKept: 'no font family found, kept {family}',
  radius: '{px}px from {from}',
  radiusClamped: '{px}px from {from}, limited to {max}px',
  radiusKept: 'no radius found, kept {value} of the theme {theme}',
  spacing: '{value}px from {from}',
  spacingKept: 'not found, kept {value}px of the theme {theme}',
  scale: 'font sizes of the page are not read, the type scale stays at 1',
  layerGradient:
    'gradient from {from} written as the layer {path}, at an opacity just under the strong limit of the lint',
  layerGradientApprox:
    'gradient from {from} written as the layer {path}, drawn as a {kind} gradient stretched over the slide',
  layerGlow:
    'glow of {from} written as the layer {path}, a radial gradient placed where the element sits',
  layerGradientSkipped: 'more than {max} gradients, the later ones are left out',
  layerImage: '{src} copied to {path}',
  logoImage: '{src} copied to {path} as the logo',
  imageSkipped: '{src} not copied: {why}',
  whyRemote: 'it is not a local file',
  whyOutside: 'its path leaves the folder of the page',
  whyMissing: 'the file could not be read',
  whyLarge: 'it is larger than {max} bytes',
  whyType: 'only png, jpg, webp, gif and svg files are copied',
  whyUnsafe:
    'the file does not look like the format its name says, or an svg holds scripts or links',
  motion: 'entrance {enter}, {duration} ms',
  motionKept: 'entrance {enter}',
  motionKeyframes: 'the keyframes of the page are not copied, only the kind of entrance is named',
  sheetSkipped: '{href} not read: {why}',
  whySheetRemote: 'it is a remote address',
  whySheetLimit: 'more than {max} stylesheets',
  whySheetBudget: 'the stylesheets are larger than {max} bytes together',
  cssTruncated: 'the stylesheet has more than {max} rules, the later ones are left out',
  varsUnresolved: '{count} values use var() that could not be resolved and were skipped',
} as const;

export type NoteKey = keyof typeof NOTES;

/** The text of one report line. */
export const importNote = (key: NoteKey, params: Params = {}): string => fill(NOTES[key], params);

/** Headings and summary lines of the printed report. */
const UI = {
  written: 'Wrote the theme {name} to {file} ({count} files).',
  dryRun:
    'Dry run: the theme {name} would be written to {file} ({count} files). Nothing was written.',
  taken: 'Taken from the page',
  approximated: 'Approximated',
  unmapped: 'Not mapped',
  ignored:
    'Ignored for safety: {scripts} scripts, {handlers} inline handlers, {frames} frames, {remote} remote references, {imports} imports, {blocked} paths outside the folder.',
  next: 'Use it with `pnyx theme apply {dir}`.',
} as const;

export type ImportUiKey = keyof typeof UI;

export const importUi = (key: ImportUiKey, params: Params = {}): string => fill(UI[key], params);
