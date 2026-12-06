// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { runRules } from '../report/run';
import type { Result } from '@pnyx/core';
import type { RenderOutput } from '@pnyx/render';
import type { LintReport } from '../types';
import { ENTRY, withDeck } from './deck-files';
import { measure, stageOf } from './measure';
import type { OpenDeck } from './measure';
import type { BrowserPort, FsPort } from './ports';
import { takeShots } from './shots';
import type { LintOptions, ScreenshotOptions, Screenshots } from './types';

/** The two ports the browser lint needs. */
export interface BrowserLintDeps {
  readonly browser: BrowserPort;
  readonly fs: FsPort;
}

const PRINT_QUERY = '?mode=print';

/** The browser lint, screenshots and contact sheets over two ports. */
export function createBrowserLint({ browser, fs }: BrowserLintDeps) {
  const open: OpenDeck = (deck, mode) => {
    const stage = stageOf(deck.index);
    return browser.open(`${fs.url(deck.dir, ENTRY)}${mode.print ? PRINT_QUERY : ''}`, {
      viewport: { width: stage.w, height: stage.h },
      reducedMotion: mode.reducedMotion,
      freeze: mode.print,
    });
  };

  return {
    /** Renders the deck folder in Chromium, measures it and judges the measurements in Node. */
    lintDeck: (output: RenderOutput, options: LintOptions = {}): Promise<Result<LintReport>> =>
      withDeck(fs, output, options.assets, async (deck) =>
        runRules(await measure(open, deck, options), undefined, options.skip),
      ),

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
