// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Hard limits of the theme import. Input beyond them is cut off or refused, never parsed on. */
export const IMPORT_LIMITS = {
  /** The page itself. */
  maxSourceBytes: 2_000_000,
  /** All linked stylesheets together. */
  maxCssBytes: 2_000_000,
  maxCssFiles: 20,
  maxRules: 5000,
  maxDeclarationsPerRule: 200,
  /** Nesting of at-rules, such as media inside supports. Deeper blocks are skipped. */
  maxNesting: 8,
  /** Depth of one `var()` chain, and the number of substitutions of one value. */
  maxVarDepth: 12,
  maxVarSteps: 400,
  maxValueChars: 4000,
  maxGradientStops: 8,
  maxGradientLayers: 2,
  maxAttributes: 64,
  /** One copied picture, and the larger bound for a vector one. */
  maxImageBytes: 1_000_000,
  maxSvgBytes: 100_000,
  /** A copied picture sits as a layer of this height (percent of the slide) and strength. */
  pictureSize: 60,
  pictureOpacity: 0.6,
  /** Clamps for what is read from the page. */
  maxRadiusPx: 32,
  gapPx: { min: 8, max: 64 },
  paddingPx: { min: 24, max: 160 },
  durationMs: { min: 150, max: 1200 },
  /** What a saturated colour needs against the background to count as an accent, and the hue distance of a second one. */
  minAccentContrast: 3,
  minHueGap: 30,
  /** WCAG steps: how far a colour moves towards `ink` per round, and how many rounds. */
  contrastStep: 0.08,
  contrastRounds: 12,
} as const;
