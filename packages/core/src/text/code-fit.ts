// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';

/** What a code slide holds that decides how big its code can be. */
export interface CodeFitInput {
  /** Lines of code. */
  readonly lines: number;
  /** Characters of the longest line, tabs counted as `TAB_WIDTH`. */
  readonly longest: number;
  /** Lines of the slide title: 0 without a title. */
  readonly titleLines: number;
  readonly caption: boolean;
  /** Whether a callout column sits next to the code. */
  readonly callouts: boolean;
}

/** The code size in px at the 1920 px stage, and whether it reaches the smallest readable size. */
export interface CodeFit {
  readonly size: number;
  readonly fits: boolean;
}

/**
 * Geometry of the code slide at the 1920 x 1080 stage, in px. The renderer and the schema check
 * read the same model, so a deck that passes validation never needs a cut. The values match the
 * layout CSS of `code` in render: change both together.
 */
export const CODE_FIT = {
  maxSize: 30,
  /** The browser lint's smallest text size: code is not exempt. */
  minSize: 22,
  /** Line height of the code as a multiple of the size. */
  lineHeight: 1.3,
  /** Advance of one monospace character as a multiple of the size. */
  charWidth: 0.6,
  /** Line numbers and side padding of a line, in multiples of the size. */
  gutter: 4.6,
  /** Height of the body below a one-line title, and what each part takes from it. */
  bodyHeight: 772,
  noTitleBonus: 118,
  titleLine: 70,
  captionHeight: 64,
  /** Panel bar and the padding above and below the code. */
  chrome: 70,
  width: 1728,
  /** Code rows next to callouts: with the panel border and the gap, the cards start on the 8 px grid. */
  widthWithCallouts: 1038,
  tabWidth: 2,
} as const;

/** Length of a line as the code layout draws it: a tab takes `tabWidth` columns. */
export const codeLineWidth = (line: string): number =>
  line.length + (CODE_FIT.tabWidth - 1) * (line.split('\t').length - 1);

/** Lines a slide title takes at the title size, a cheap estimate from its length. */
export const titleLinesOf = (title: string | undefined): number =>
  title === undefined ? 0 : title.length > 46 ? 2 : 1;

type Space = Omit<CodeFitInput, 'lines' | 'longest'>;

/** Height and width in px that the code rows get on a slide with these parts. */
function spaceOf(input: Space): { height: number; width: number } {
  const F = CODE_FIT;
  const title = input.titleLines === 0 ? F.noTitleBonus : -(input.titleLines - 1) * F.titleLine;
  return {
    height: F.bodyHeight - F.chrome + title - (input.caption ? F.captionHeight : 0),
    width: input.callouts ? F.widthWithCallouts : F.width,
  };
}

/** How many lines, and how many characters per line, a slide holds at the smallest size. */
export function codeCapacity(input: Space): { lines: number; length: number } {
  const F = CODE_FIT;
  const { height, width } = spaceOf(input);
  return {
    lines: Math.min(DEFAULTS.text.codeLines, Math.floor(height / (F.minSize * F.lineHeight))),
    length: Math.min(
      DEFAULTS.text.codeLineLength,
      Math.floor((width / F.minSize - F.gutter) / F.charWidth),
    ),
  };
}

/** The largest code size from `minSize` to `maxSize` at which every line and row fits. */
export function fitCode(input: CodeFitInput): CodeFit {
  const F = CODE_FIT;
  const { height, width } = spaceOf(input);
  const byHeight = height / (Math.max(1, input.lines) * F.lineHeight);
  const byWidth = width / (Math.max(1, input.longest) * F.charWidth + F.gutter);
  const best = Math.floor(Math.min(F.maxSize, byHeight, byWidth));
  return { size: Math.max(F.minSize, best), fits: best >= F.minSize };
}
