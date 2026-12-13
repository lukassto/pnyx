// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { parseOrigin, slideOrigin, spokenWordCount } from '@pnyx/core';
import type { Deck, Slide } from '@pnyx/core';
import { RENDER_DEFAULTS } from '../config/defaults';
import { inlineToPlain, parseInline } from '@pnyx/core';
import { sha256, toHex } from '../csp/sha256';
import { notesHtml } from './notes-html';
import { slideTitle } from './slide';
import type { Identity } from './identity';
import type { Stage } from './stage';

interface SlideData {
  id: string;
  index: number;
  type: string;
  title: string;
  timingSec: number;
  notesHtml: string;
  notesText: string;
  /** Words of the notes without the cue lines, which the notes rules of the lint measure. */
  spokenWords: number;
  /** How a demo slide opens: in a window, or in the deck. */
  demo?: 'window' | 'embed';
  /** The address of a demo, for `U` on the speaker page. Only a checked demo address. */
  demoUrl?: string;
  /** Build steps, only when the slide has any. */
  steps?: number;
  pointer?: { x: number; y: number };
  marks?: readonly { x: number; y: number; w: number; h: number; label?: string | undefined }[];
}

/** The JSON that both pages embed in `pnx-data`. */
export interface PageData {
  v: 1;
  deckId: string;
  title: string;
  lang: string;
  /** The stage size, and for a `fill` stage the range it follows the window in. */
  aspect: Stage;
  durationSec: number;
  theme: { name: string; scheme: 'light' | 'dark' };
  slides: SlideData[];
  ui: Record<string, string>;
  /** The trust level and what extensions the page carries. */
  trust: TrustRecord;
  /** Whether the pnyx mark is drawn. */
  watermark: boolean;
  /** The origins the deck page may frame. Empty unless the owner accepted a host. */
  network: { hosts: readonly string[] };
  /** Which tool and version built the page. */
  generator: Identity;
  /** What the deck suggests for the arrangement of the speaker page, when it says anything. */
  presenter?: NonNullable<Deck['meta']['presenter']>;
}

interface TrustRecord {
  level: string;
  cssBytes: number;
  cssRules: number;
  layouts: number;
  scripts: number;
}

/** A short stable id of a deck, from its title and slide ids. */
function deckId(deck: Deck): string {
  const source = [deck.meta.title, ...deck.slides.map((slide) => slide.id)].join('\n');
  return toHex(sha256(new TextEncoder().encode(source))).slice(0, 12);
}

/**
 * Seconds per slide. Slides with their own timing keep it. The rest share what is left of the
 * planned duration, or use the default seconds of the deck, or one minute.
 */
function timings(deck: Deck): number[] {
  const own = deck.slides.map((slide) => slide.timing);
  const fixed = own.reduce<number>((sum, value) => sum + (value ?? 0), 0);
  const open = own.filter((value) => value === undefined).length;
  const total = (deck.meta.duration ?? 0) * 60;
  const dflt = deck.meta.timing?.defaultSeconds;
  const share =
    dflt ??
    (total > fixed && open > 0
      ? Math.round((total - fixed) / open)
      : RENDER_DEFAULTS.timing.fallbackSeconds);
  return own.map((value) => value ?? share);
}

/** What `buildPageData` reads. */
export interface DataInput {
  deck: Deck;
  aspect: Stage;
  themeName: string;
  scheme: 'light' | 'dark';
  ui: Record<string, string>;
  steps?: readonly number[];
  trust?: TrustRecord;
  watermark?: boolean;
  /** Origins that the deck page may frame. */
  network?: readonly string[];
  generator: Identity;
}

const slideData = (
  slide: Slide,
  index: number,
  seconds: number,
  steps: number,
  plan: readonly string[],
): SlideData => ({
  id: slide.id,
  index,
  type: slide.type,
  title: slideTitle(slide),
  timingSec: seconds,
  notesHtml: notesHtml(slide.notes),
  notesText: inlineToPlain(parseInline(slide.notes).nodes),
  spokenWords: spokenWordCount(slide.notes),
  ...(steps > 0 ? { steps } : {}),
  ...(slide.type === 'demo' ? { demo: demoMode(slide, plan), ...demoUrlOf(slide) } : {}),
  ...(slide.pointer === undefined ? {} : { pointer: slide.pointer }),
  ...(slide.marks === undefined ? {} : { marks: slide.marks }),
});

/** Embed only when the deck can load the host, so the speaker page offers the same as the deck. */
const demoMode = (
  slide: Extract<Slide, { type: 'demo' }>,
  hosts: readonly string[],
): 'window' | 'embed' => {
  const origin = slideOrigin(slide);
  return origin !== undefined && hosts.includes(origin) ? 'embed' : 'window';
};

/** The address of a demo when it is a valid demo address, else nothing. */
const demoUrlOf = (slide: Extract<Slide, { type: 'demo' }>): { demoUrl?: string } =>
  slide.url !== undefined && parseOrigin(slide.url, RENDER_DEFAULTS.demo.maxUrl) !== undefined
    ? { demoUrl: slide.url }
    : {};

/** The JSON of the `pnx-data` element, shared by the deck page and the notes page. */
export function buildPageData(input: DataInput): PageData {
  const { deck } = input;
  const seconds = timings(deck);
  return {
    v: 1,
    deckId: deckId(deck),
    title: inlineToPlain(parseInline(deck.meta.title).nodes),
    lang: deck.meta.lang,
    aspect: input.aspect,
    durationSec:
      deck.meta.duration === undefined
        ? seconds.reduce((a, b) => a + b, 0)
        : deck.meta.duration * 60,
    theme: { name: input.themeName, scheme: input.scheme },
    slides: deck.slides.map((slide, index) =>
      slideData(slide, index, seconds[index] ?? 0, input.steps?.[index] ?? 0, input.network ?? []),
    ),
    ui: input.ui,
    trust: input.trust ?? { level: 'strict', cssBytes: 0, cssRules: 0, layouts: 0, scripts: 0 },
    watermark: input.watermark ?? true,
    network: { hosts: input.network ?? [] },
    generator: input.generator,
    ...(deck.meta.presenter === undefined ? {} : { presenter: deck.meta.presenter }),
  };
}
