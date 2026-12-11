// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { collectSource, motionSource } from '../collect/bundle';
import type { RawMeasurements } from '../collect/raw';
import { fillCanvas } from '@pnyx/render';
import { THRESHOLDS } from '../config/thresholds';
import { normalise } from '../report/normalise';
import type { Measurements } from '../types';
import { sampleBackgrounds } from './background';
import { decode } from './deck-files';
import type { PageSession } from './ports';
import type { Deck, LintOptions } from './types';

/** Opens a page of the deck. `print` stacks all slides, static and frozen. */
export type OpenDeck = (
  deck: Deck,
  mode: { print: boolean; reducedMotion: boolean },
) => Promise<PageSession>;

/** The stage size from the data element of the page. `fill` marks a stage that follows the window. */
export interface PageStage {
  readonly w: number;
  readonly h: number;
  readonly fill?: {
    readonly w: number;
    readonly h: number;
    readonly min: number;
    readonly max: number;
  };
}

/** The stage size from the data element of the page, so a 4:3 deck gets a 4:3 viewport. */
export function stageOf(index: string): PageStage {
  const match = /id="pnx-data"[^>]*>([^<]*)</.exec(index);
  try {
    const aspect = (JSON.parse(match?.[1] ?? '{}') as { aspect?: PageStage }).aspect;
    if (aspect !== undefined) return aspect;
  } catch {
    // an unreadable data element falls back to the default stage
  }
  return { w: THRESHOLDS.stage.width, h: THRESHOLDS.stage.height };
}

/** Runs `use` on a page and closes it afterwards, also when `use` throws. */
async function withPage<T>(page: PageSession, use: (page: PageSession) => Promise<T>): Promise<T> {
  try {
    return await use(page);
  } finally {
    await page.close();
  }
}

/** One window a deck is measured at: its name and the page size the browser opens. */
export interface Viewport {
  readonly label: string;
  readonly w: number;
  readonly h: number;
}

/**
 * The windows a deck is measured at: its stage, or for a `fill` stage each reference window of
 * the config, because the layout changes with the window. A reference window is opened at the
 * size of its canvas, which has its shape and lays out the same, at a scale of one, so every
 * slide fits the page and screenshots of the background see all of it.
 */
export function viewportsOf(
  stage: PageStage,
  windows: readonly (readonly [number, number])[] = THRESHOLDS.fillViewports,
): Viewport[] {
  const { fill } = stage;
  if (fill === undefined) return [{ label: `${stage.w}x${stage.h}`, w: stage.w, h: stage.h }];
  return windows.map(([w, h]) => ({ label: `${w}x${h}`, ...fillCanvas(w, h, fill) }));
}

/** What the print page of one window yields: the raw measurements and the failed requests. */
interface Printed {
  readonly raw: RawMeasurements;
  readonly failed: readonly string[];
}

/** Measures the deck in print mode: all slides stacked, static and frozen. */
async function measurePrint(open: OpenDeck, deck: Deck): Promise<Printed> {
  return withPage(await open(deck, { print: true, reducedMotion: false }), async (page) => ({
    raw: await sampleBackgrounds(page, await page.evaluate<RawMeasurements>(collectSource())),
    failed: [...page.failures()],
  }));
}

/** Asks a reduced-motion page which animations still run. The answer does not depend on the window. */
async function measureMotion(open: OpenDeck, deck: Deck): Promise<Measurements['motion']> {
  return withPage(await open(deck, { print: false, reducedMotion: true }), (page) =>
    page.evaluate<Measurements['motion']>(motionSource()),
  );
}

/** The measurements of one print page, with the motion answer and the deck's own files. */
function judged(
  printed: Printed,
  motion: Measurements['motion'],
  deck: Deck,
  options: LintOptions,
): Measurements {
  const files = deck.output.files
    .filter((f) => /\.(html|css|js)$/.test(f.path))
    .map((f) => ({ path: f.path, text: decode(f.content) }));
  return normalise(printed.raw, {
    files,
    failed: printed.failed,
    motion,
    trust: options.trust ?? 'strict',
  });
}

/** Measures the deck in print mode, then asks a reduced-motion page which animations still run. */
export async function measure(
  open: OpenDeck,
  deck: Deck,
  options: LintOptions,
): Promise<Measurements> {
  const printed = await measurePrint(open, deck);
  return judged(printed, await measureMotion(open, deck), deck, options);
}

/**
 * Measures the deck at several windows. The print pages of all windows load at the same time in
 * the one browser, and the motion question is asked once, so a `fill` deck costs about one window
 * of time rather than one per window.
 */
export async function measureEach(
  opens: readonly OpenDeck[],
  deck: Deck,
  options: LintOptions,
): Promise<Measurements[]> {
  const [first] = opens;
  if (first === undefined) return [];
  const [motion, ...printed] = await Promise.all([
    measureMotion(first, deck),
    ...opens.map((open) => measurePrint(open, deck)),
  ]);
  return printed.map((p) => judged(p, motion, deck, options));
}
