// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { MessageEntry } from './catalog';
import type { BrowserLintCode } from './codes';

/** Messages of the browser lint. `{measured}` and `{limit}` carry the numbers. */
export const LINT_MESSAGES: Record<BrowserLintCode, MessageEntry> = {
  E_LINT_OVERFLOW: {
    message:
      'Content of slide {slide} is {measured} px taller or wider than its frame ({selector}).',
    fix: 'Split the slide, shorten the text or move detail into the notes.',
  },
  E_LINT_OUTSIDE_SAFE_AREA: {
    message:
      '{selector} reaches {measured} px into the margin of slide {slide}, the safe area keeps {limit} px free.',
    fix: 'Shorten the content so it stays inside the safe area.',
  },
  E_LINT_FONT_TOO_SMALL: {
    message: 'Text in {selector} is {measured} px, the minimum is {limit} px.',
    fix: 'Shorten the text instead of shrinking it, or split the slide.',
  },
  E_LINT_LOW_CONTRAST: {
    message: 'Text in {selector} has a contrast of {measured}:1, at least {limit}:1 is needed.',
    fix: 'Use a theme colour with more contrast against the background or put the text on a plain surface.',
  },
  E_LINT_ORPHAN_WORD: {
    message: 'The last line of {selector} has one word.',
    fix: 'Rephrase the text so the last line has at least {limit} words.',
  },
  E_LINT_IMAGE_LOW_RES: {
    message: 'The image {selector} has {measured} px and is shown {limit} px wide.',
    fix: 'Use an image that is at least {limit} px wide.',
  },
  E_LINT_IMAGE_DISTORTED: {
    message: 'The image {selector} is stretched by {measured} percent.',
    fix: 'Use an image with the aspect ratio of its frame or set a crop with the image options.',
  },
  E_LINT_ASSET_MISSING: {
    message: 'The file {selector} did not load.',
    fix: 'Check the path, copy the file into the deck folder and render again.',
  },
  E_LINT_ASSET_BLOCKED: {
    message: 'The page blocked or tried to load {selector}.',
    fix: 'Use files from the deck folder only. The page may load nothing from the network.',
  },
  E_LINT_TITLE_MISALIGNED: {
    message:
      'The title of slide {slide} starts {measured} px from the title position of other {limit} slides.',
    fix: 'Use the same layout settings for slides of one type.',
  },
  E_LINT_OFF_GRID: {
    message: '{selector} is {measured} px off the {limit} px grid.',
    fix: 'Use spacing and sizes that are multiples of {limit} px.',
  },
  E_LINT_CARD_HEIGHT: {
    message: 'The cards in {selector} differ in height by {measured} px.',
    fix: 'Give the cards a similar amount of text or use the layout that equalises them.',
  },
  E_LINT_TEXT_OVERLAP: {
    message: 'The text of {selector} overlaps other text by {measured} px.',
    fix: 'Shorten the text or split the slide.',
  },
  E_LINT_OFF_TOKEN_COLOR: {
    message: '{selector} uses the colour {measured}, which is not a theme token.',
    fix: 'Use theme colours only.',
  },
  E_LINT_TOO_MANY_FONTS: {
    message: 'Slide {slide} uses {measured} font families, the limit is {limit}.',
    fix: 'Use the heading and the body font of the theme only.',
  },
  E_LINT_TOO_MANY_SIZES: {
    message: 'Slide {slide} uses {measured} font sizes, the limit is {limit}.',
    fix: 'Remove text that needs its own size or split the slide.',
  },
  E_LINT_CYRILLIC_GLYPHS: {
    message: 'The font of {selector} has no Cyrillic glyphs.',
    fix: 'Choose a theme with a Cyrillic font.',
  },
  E_LINT_TOO_DENSE: {
    message: 'Text covers {measured} percent of slide {slide}, the limit is {limit} percent.',
    fix: 'Split the slide or move detail into the notes.',
  },
  E_LINT_LOW_FILL: {
    message:
      'Content fills {measured} percent of slide {slide}, at least {limit} percent is expected.',
    fix: 'Use a layout that fits the amount of content or add a visual.',
  },
  E_LINT_COLUMN_IMBALANCE: {
    message:
      'The shortest column of slide {slide} is {measured} percent of the tallest, at least {limit} percent is expected.',
    fix: 'Balance the content of the columns.',
  },
  E_LINT_TITLE_WRAPS: {
    message: 'The title of slide {slide} wraps to {measured} lines, the limit is {limit}.',
    fix: 'Shorten the title.',
  },
  E_LINT_REPEATED_LAYOUT: {
    message:
      'Slide {slide} is number {measured} in a row with the same layout, the limit is {limit}.',
    fix: 'Use a different slide type for part of the content.',
  },
  E_LINT_HERO_STREAK: {
    message:
      'Slide {slide} is number {measured} in a row of large-type slides, the limit is {limit}.',
    fix: 'Insert a slide with detail or a visual.',
  },
  E_LINT_NO_VISUAL: {
    message: 'Slide {slide} has text only.',
    fix: 'Add an image, a chart-like layout, cards or a stat.',
  },
  E_LINT_EMOJI: {
    message: '{selector} contains {measured} emoji.',
    fix: 'Use a card icon or an image instead.',
  },
  E_LINT_CENTRED_BODY: {
    message: 'Body text in {selector} is centred.',
    fix: 'Align body text to the left.',
  },
  E_LINT_PRESENTER_TEXT: {
    message: 'Slide {slide} shows text meant for the speaker: {selector}.',
    fix: 'Move it into the notes.',
  },
  E_LINT_NOTES_TOO_LONG: {
    message: 'The notes of slide {slide} have {measured} words, the limit is {limit}.',
    fix: 'Write cues, not a script.',
  },
  E_LINT_NOTES_PACE: {
    message: 'The notes of slide {slide} need {measured} s to read, the slide has {limit} s.',
    fix: 'Shorten the notes or give the slide more time.',
  },
  E_LINT_MOTION_NOT_REDUCED: {
    message: '{measured} animations keep running with reduced motion on slide {slide}.',
    fix: 'Stop motion under prefers-reduced-motion.',
  },
  E_LINT_RESERVED_NAME: {
    message: 'Custom content in slide {slide} uses the reserved name {selector}.',
    fix: 'Rename it. Names that start with pnx- belong to pnyx.',
  },
  E_LINT_CUSTOM_CODE: {
    message: 'Custom content in slide {slide} contains {selector}.',
    fix: 'Remove it. Custom content may not run or load code.',
  },
  E_LINT_EXTERNAL_URL: {
    message: '{file} loads {selector} from the network.',
    fix: 'Use files from the deck folder only.',
  },
  E_LINT_CSP_MISSING: {
    message: '{file} has no Content-Security-Policy.',
    fix: 'Render the deck with pnyx again.',
  },
  E_LINT_BROWSER_UNAVAILABLE: {
    message: 'The browser lint cannot start a browser: {detail}',
    fix: 'Run "npm install -D playwright-core" and "npx playwright install chromium", or set PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH.',
  },
  E_LINT_PAGE_FAILED: {
    message: 'The rendered page could not be measured: {detail}',
    fix: 'Render the deck again and check that index.html opens in a browser.',
  },
};
