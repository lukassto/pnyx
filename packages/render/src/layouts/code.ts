// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import {
  codeLineWidth,
  fitCode,
  parseCalloutLines,
  parseHighlightSpec,
  stepsOfLine,
  titleLinesOf,
} from '@pnyx/core';
import type { LineRange, Slide } from '@pnyx/core';
import { anim } from '../css/animations';
import { html, join, NONE, text } from '../html/safe';
import type { Html } from '../html/safe';
import { inline } from '../html/inline';
import type { CodeToken } from '../types';
import { CODE_CSS } from './code-css';
import type { LayoutContext } from './context';
import { defineLayout } from './define';
import { head } from './parts';

type CodeSlide = Extract<Slide, { type: 'code' }>;
type Groups = readonly (readonly LineRange[])[];

const token = (t: CodeToken): Html =>
  t.kind === undefined
    ? text(t.text)
    : html`<span class="tk-${text(t.kind)}">${text(t.text)}</span>`;

const inRanges = (ranges: readonly LineRange[], line: number): boolean =>
  ranges.some(([from, to]) => line >= from && line <= to);

const overlaps = (a: readonly LineRange[], b: readonly LineRange[]): boolean =>
  a.some(([from, to]) => b.some(([f, t]) => from <= t && f <= to));

/** "line 6", "lines 8, 14" or "lines 20 to 22", in the deck language. */
function rangeLabel(ranges: readonly LineRange[], ctx: LayoutContext): string {
  const [first] = ranges;
  if (ranges.length === 1 && first !== undefined && first[0] === first[1])
    return ctx.say('codeLine', { n: String(first[0]) });
  const parts = ranges.map(([from, to]) =>
    from === to ? String(from) : ctx.say('codeRange', { from: String(from), to: String(to) }),
  );
  return ctx.say('codeLines', { list: parts.join(', ') });
}

interface Callout {
  readonly title: string;
  readonly text: string;
  readonly ranges: readonly LineRange[];
}

const calloutsOf = (slide: CodeSlide): Callout[] =>
  (slide.callouts ?? []).flatMap((c) => {
    const ranges = parseCalloutLines(c.lines);
    return ranges === undefined ? [] : [{ title: c.title, text: c.text, ranges }];
  });

function calloutCards(
  callouts: readonly Callout[],
  groups: Groups | undefined,
  ctx: LayoutContext,
): Html {
  if (callouts.length === 0) return NONE;
  const cards = callouts.map((c) => {
    const steps = (groups ?? []).flatMap((g, i) => (overlaps(g, c.ranges) ? [i + 1] : []));
    const own = steps.length === 0 ? NONE : html` data-g="${text(steps.join(' '))}"`;
    return html`<li class="pnx-card pnx-callout"${own} ${anim()}>
      <p class="pnx-callout-head"><span class="pnx-callout-title">${inline(c.title)}</span><span class="pnx-callout-at">${text(rangeLabel(c.ranges, ctx))}</span></p>
      <p class="pnx-callout-text">${inline(c.text)}</p>
    </li>`;
  });
  return html`<ol class="pnx-callouts">${join(cards)}</ol>`;
}

/** Lines marked without steps: the `highlight` list and the lines of every callout. */
function focusOf(slide: CodeSlide, callouts: readonly Callout[]): (line: number) => boolean {
  const listed = new Set(Array.isArray(slide.highlight) ? slide.highlight : []);
  return (line) => listed.has(line) || callouts.some((c) => inRanges(c.ranges, line));
}

function bar(slide: CodeSlide): Html {
  const file =
    slide.filename === undefined
      ? NONE
      : html`<span class="pnx-code-file">${text(slide.filename)}</span>`;
  return html`<div class="pnx-code-bar">${file}<span class="pnx-code-lang">${text(slide.language)}</span></div>`;
}

export const codeLayout = defineLayout('code', {
  fields: ['title', 'language', 'filename', 'code', 'caption', 'highlight', 'callouts'],
  css: CODE_CSS,
  render: (slide, ctx) => {
    const source = slide.code.replace(/\n$/, '');
    const plain = source.split('\n');
    const lines = ctx.highlight?.(source, slide.language);
    const spec =
      typeof slide.highlight === 'string' ? parseHighlightSpec(slide.highlight) : undefined;
    const groups = spec?.ok === true ? spec.groups : undefined;
    const callouts = calloutsOf(slide);
    const focused = groups === undefined ? focusOf(slide, callouts) : () => false;
    const rows = plain.map((line, index) => {
      const tokens = lines?.[index];
      const content = tokens === undefined ? text(line) : join(tokens.map(token));
      const own = groups === undefined ? [] : stepsOfLine(groups, index + 1);
      const flag = focused(index + 1) ? html` data-hl="1"` : NONE;
      const steps = own.length === 0 ? NONE : html` data-g="${text(own.join(' '))}"`;
      return html`<span class="pnx-ln" data-n="${index + 1}" ${flag}${steps}>${content}</span>`;
    });
    const fit = fitCode({
      lines: plain.length,
      longest: Math.max(0, ...plain.map(codeLineWidth)),
      titleLines: titleLinesOf(slide.title),
      caption: slide.caption !== undefined,
      callouts: callouts.length > 0,
    });
    const anyFocus = groups === undefined && plain.some((_, i) => focused(i + 1));
    const attrs = html`${groups === undefined ? NONE : html` data-steps="${groups.length}"`}${callouts.length === 0 ? NONE : html` data-callouts="${callouts.length}"`}${anyFocus ? html` data-focus="1"` : NONE}`;
    return html`${head(slide.title)}
      <div class="pnx-body">
        <div class="pnx-code-wrap"${attrs}>
          ${join((groups ?? []).slice(1).map((_, i) => html`<i class="pnx-hl-mark" data-build="${i + 1}" aria-hidden="true"></i>`))}
          <div class="pnx-code-panel" ${anim()}>
            ${bar(slide)}
            <pre style="font-size:${fit.size}px"><code>${join(rows)}</code></pre>
          </div>
          ${calloutCards(callouts, groups, ctx)}
          ${
            slide.caption === undefined
              ? NONE
              : html`<p class="pnx-caption" ${anim()}>${inline(slide.caption)}</p>`
          }
        </div>
      </div>`;
  },
});
