// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { runRules } from '../report/run';
import { mergeViewports } from '../report/viewports';
import type { Result } from '@pnyx/core';
import type { RenderOutput } from '@pnyx/render';
import type { LintReport } from '../types';
import { ENTRY, withDeck } from './deck-files';
import { measure, measureEach, stageOf, viewportsOf } from './measure';
import type { OpenDeck } from './measure';
import type { BrowserPort, FsPort } from './ports';
import { takeShots } from './shots';
import type { Deck, LintOptions, ScreenshotOptions, Screenshots } from './types';

/** The two ports the browser lint needs. */
export interface BrowserLintDeps {
  readonly browser: BrowserPort;
  readonly fs: FsPort;
}

const PRINT_QUERY = '?mode=print';

/** The browser lint, screenshots and contact sheets over two ports. */
export function createBrowserLint({ browser, fs }: BrowserLintDeps) {
  const openAt =
    (size?: { w: number; h: number }): OpenDeck =>
    (deck, mode) => {
      const stage = size ?? stageOf(deck.index);
      return browser.open(`${fs.url(deck.dir, ENTRY)}${mode.print ? PRINT_QUERY : ''}`, {
        viewport: { width: stage.w, height: stage.h },
        reducedMotion: mode.reducedMotion,
        freeze: mode.print,
      });
    };
  const open = openAt();

  /** One run per window: a fixed stage has one, a `fill` stage one per reference window. */
  const lintAll = async (deck: Deck, options: LintOptions): Promise<LintReport> => {
    const stage = stageOf(deck.index);
    if (stage.fill === undefined)
      return runRules(await measure(open, deck, options), undefined, options.skip);
    const views = viewportsOf(stage, options.viewports);
    const measured = await measureEach(
      views.map((view) => openAt(view)),
      deck,
      options,
    );
    return mergeViewports(
      measured.map((m, i) => ({
        viewport: views[i]?.label ?? '',
        report: runRules(m, undefined, options.skip),
      })),
    );
  };

  return {
    /** Renders the deck folder in Chromium, measures it and judges the measurements in Node. */
    lintDeck: (output: RenderOutput, options: LintOptions = {}): Promise<Result<LintReport>> =>
      withDeck(fs, output, options.assets, (deck) => lintAll(deck, options)),

    /** PNG per slide at the stage size, optionally scaled down and capped. */
    screenshotSlides: (
      output: RenderOutput,
      options: ScreenshotOptions = {},
    ): Promise<Result<Screenshots>> =>
      withDeck(fs, output, options.assets, async (deck) => {
        const page = await open(deck, { print: true, reducedMotion: true });
        try {
          return await takeShots(page, options);
        } finally {
          await page.close();
        }
      }),
  };
}

/** The object `createBrowserLint` returns. */
export type BrowserLint = ReturnType<typeof createBrowserLint>;
