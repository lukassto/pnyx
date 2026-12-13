// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { RENDER_DEFAULTS } from '../config/defaults';
import { html, join, text } from '../html/safe';
import type { Html } from '../html/safe';
import { speakerFontCss } from './speaker-fonts';
import type { ResolvedFont } from '../types';
import { DECK_RUNTIME_JS, NOTES_RUNTIME_JS, SPEAKER_CSS } from '../runtime/bridge';
import type { BrandColors } from './brand-head';
import type { PageData } from './data';
import { buildPage } from './page';
import { canvasOf } from './stage';
import type { Stage } from './stage';
import type { PageInput } from './page';

/** What differs between the two pages: shared data, CSS and the slide sections. */
export interface PagesInput {
  readonly lang: string;
  readonly theme: string;
  readonly aspect: string;
  readonly stage: Stage;
  /** The density of a fill stage, as `data-stage-density` on the page when it is not the default. */
  readonly density?: string | undefined;
  readonly scheme: 'primary' | 'alt';
  readonly print: boolean;
  readonly liveReload: boolean;
  readonly media: boolean;
  /** Origins the deck page may frame. The speaker page never frames anything. */
  readonly frameSrc: readonly string[];
  readonly data: PageData;
  readonly css: string;
  readonly sections: readonly Html[];
  /** The slides of the speaker page: posters and labels instead of players. */
  readonly speakerSections: readonly Html[];
  /** Built-in fonts the speaker page interface needs and the deck CSS does not already embed. */
  readonly speakerFonts: readonly ResolvedFont[];
  readonly extraScripts: readonly string[];
  readonly singleFile: boolean;
  readonly assetBase: string | undefined;
  /** The background and text colour of the scheme the pages open in. */
  readonly brand: BrandColors;
  /** The theme's transition between slides, used where a slide names none. */
  readonly transition?: string | undefined;
}

/** The deck page and the speaker page. Single-file output inlines the CSS and the runtime; the speaker page always inlines its interface CSS. */
export function buildPages(input: PagesInput): { deckHtml: string; notesHtml: string } {
  const { data, singleFile, sections } = input;
  const base = input.assetBase ?? RENDER_DEFAULTS.files.assetDir;
  const common: Omit<PageInput, 'body' | 'script'> = {
    lang: input.lang,
    title: data.title,
    theme: input.theme,
    generator: `${data.generator.name} ${data.generator.version}`,
    aspect: input.aspect,
    density: input.density,
    scheme: input.scheme,
    print: input.print,
    liveReload: input.liveReload,
    data,
    media: input.media,
    brand: input.brand,
    css: singleFile ? { inline: input.css } : { href: `${base}deck.css` },
  };
  const vt =
    input.transition === undefined ? html`` : html` data-transition="${text(input.transition)}"`;
  const canvas = canvasOf(input.stage);
  const stage = html`<main class="pnx-viewport"${vt}>
    <div class="pnx-stage" style="--pnx-w:${canvas.w};--pnx-h:${canvas.h}">${join(sections)}</div>
  </main>`;
  const notesBody = html`<template id="pnx-slides">${join(input.speakerSections)}</template>
    <main id="pnx-notes-root"></main>`;
  const deck = buildPage({
    ...common,
    body: stage,
    script: singleFile ? { code: DECK_RUNTIME_JS } : { src: `${base}deck.js` },
    extraScripts: input.extraScripts,
    frameSrc: input.frameSrc,
  });
  const notes = buildPage({
    ...common,
    title: `${data.title}: ${data.ui['deck.speaker'] ?? ''}`,
    body: notesBody,
    // The speaker page frames nothing, so it does not carry the hosts of the deck page.
    data: { ...data, network: { hosts: [] } },
    pageCss: `${speakerFontCss(input.speakerFonts, { singleFile, base })}${SPEAKER_CSS}`,
    script: singleFile ? { code: NOTES_RUNTIME_JS } : { src: `${base}notes.js` },
  });
  return { deckHtml: deck.html, notesHtml: notes.html };
}
