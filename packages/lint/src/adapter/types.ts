// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { RenderOutput } from '@pnyx/render';

export interface LintOptions {
  /** Files that the deck references but the render output does not contain, by deck-relative path. */
  readonly assets?: Readonly<Record<string, Uint8Array>>;
  /** `custom` allows custom content, which the rules then scan for code. Default `strict`. */
  readonly trust?: 'strict' | 'custom';
  /** Rule ids to skip. */
  readonly skip?: readonly string[];
  /**
   * The windows a `fill` deck is measured at, as width and height. Default: the reference
   * windows of the config. Tests pass one to keep a run short.
   */
  readonly viewports?: readonly (readonly [number, number])[];
}

export interface ScreenshotOptions {
  /** Slide numbers (1-based) or ids. Default: all slides. */
  readonly slides?: readonly (number | string)[];
  /** Output size as a share of the stage width, from 0 to 1. Default 1. */
  readonly scale?: number;
  /** Most slides in one call. Further slides are returned in `skipped`. */
  readonly cap?: number;
  readonly assets?: LintOptions['assets'];
}

export interface Shot {
  readonly slide: number;
  readonly id: string;
  readonly png: Uint8Array;
}

export interface Screenshots {
  readonly shots: readonly Shot[];
  /** Slides left out because of `cap`. */
  readonly skipped: readonly number[];
}

/** What a function gets to work on: the folder of the written files and its index page. */
export interface Deck {
  readonly output: RenderOutput;
  readonly dir: string;
  readonly index: string;
}
