// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Issue, Severity } from '@pnyx/core';

/** A rectangle in px. */
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

type TextRole = 'title' | 'body' | 'caption' | 'footer';

/** One block of text: a block-level element with text of its own, measured through range rectangles. */
export interface TextBlock {
  readonly sel: string;
  readonly role: TextRole;
  /** Union of the line rectangles, relative to the slide. */
  readonly box: Box;
  readonly fontSize: number;
  readonly weight: number;
  readonly family: string;
  /** Text colours in the block as `rgba(r, g, b, a)`, one per distinct colour. */
  readonly colors: readonly string[];
  readonly opacity: number;
  /** Nearest opaque ancestor background, used when no pixels were sampled. */
  readonly bg: string;
  readonly lines: number;
  readonly lastLineWords: number;
  readonly words: number;
  readonly text: string;
  readonly align: string;
  readonly cyrillic: boolean;
  /** `document.fonts.check` for this text in its font, false means a fallback glyph. */
  readonly glyphsOk: boolean;
  readonly emoji: number;
  /** Inside a code block, where syntax colours are allowed. */
  readonly code: boolean;
  /** Hidden from assistive technology, so decoration such as a quote mark. */
  readonly decor: boolean;
  /** Sum of the word rectangles in px squared, a proxy for the ink the text covers. */
  readonly area: number;
  /** Pixels behind the words of each colour in `colors` (same order), filled in by Node. */
  readonly samples?: readonly (readonly (readonly [number, number, number])[])[];
}

export interface ImageBlock {
  readonly sel: string;
  readonly src: string;
  readonly natW: number;
  readonly natH: number;
  readonly w: number;
  readonly h: number;
  readonly box: Box;
  readonly complete: boolean;
  readonly fit: string;
}

/** A named rectangle of a slide, found by its selector. */
export interface Part {
  readonly sel: string;
  readonly box: Box;
}

/** An author-written part with the ids and classes of its markup, for the safety rules. */
export interface CustomPart {
  readonly sel: string;
  readonly ids: readonly string[];
  readonly classes: readonly string[];
  readonly html: string;
}

/** Everything measured on one slide, in px relative to the slide. */
export interface SlideMeasure {
  readonly id: string;
  readonly index: number;
  readonly type: string;
  readonly width: number;
  readonly height: number;
  readonly scrollWidth: number;
  readonly scrollHeight: number;
  readonly texts: readonly TextBlock[];
  readonly images: readonly ImageBlock[];
  readonly cards: readonly Part[];
  readonly columns: readonly Part[];
  /** What the marks of a chart or diagram cover, as a box in slide coordinates. */
  readonly graphics?: readonly Part[];
  readonly visuals: number;
  readonly presenter: readonly string[];
  readonly custom: readonly CustomPart[];
  readonly notesWords: number;
  readonly timingSec: number;
}

/** The page-wide measurements that the rules judge. */
export interface Measurements {
  /** The canvas the slides were measured on. `fill` marks a stage that follows the window. */
  readonly stage: { readonly w: number; readonly h: number; readonly fill?: boolean };
  readonly slides: readonly SlideMeasure[];
  /** Colours of the theme tokens (`--pnx-*`) as `rgb(...)` strings. */
  readonly tokens: readonly string[];
  /** Animations that still run with reduced motion on, counted on the first slide. */
  readonly motion: { readonly running: number; readonly selectors: readonly string[] };
  readonly failed: readonly string[];
  readonly files: readonly { readonly path: string; readonly text: string }[];
  readonly options: { readonly trust: 'strict' | 'custom' };
}

/** How a rule is decided: from numbers, from the browser, or by a model. */
export type Tag = 'deterministic' | 'browser' | 'llm';

/** A lint rule: its reference text and the check that turns measurements into findings. */
export interface Rule {
  readonly id: string;
  readonly code: Issue['code'];
  readonly severity: Severity;
  readonly tags: readonly Tag[];
  readonly summary: string;
  readonly rationale: string;
  readonly fix: string;
  /** Fix hints for a kind of finding, by the `variant` a finding names. They replace `fix` for that finding. */
  readonly variants?: Readonly<Record<string, string>>;
  check(m: Measurements): readonly Finding[];
}

/** A rule result before it becomes an issue: where and which numbers. */
export interface Finding {
  readonly slide?: number;
  readonly selector: string;
  readonly measured?: number | string;
  readonly limit?: number | string;
  readonly file?: string;
  /** Overrides the severity of the rule for this finding. */
  readonly severity?: Severity;
  /** The kind of finding, a key of the `variants` of the rule, which picks a matching fix hint. */
  readonly variant?: string;
}

/** A finding as reported: an issue plus the rule and the measured value. */
export interface LintFinding extends Issue {
  readonly rule: string;
  readonly slideId?: string;
  readonly selector: string;
  readonly measured?: number | string;
  readonly limit?: number | string;
  /** The window sizes a `fill` deck showed the finding at, such as `3440x1440`. */
  readonly viewports?: readonly string[];
}

/** The result of one lint run. */
export interface LintReport {
  readonly findings: readonly LintFinding[];
  readonly errors: number;
  readonly warnings: number;
  readonly slides: number;
}
