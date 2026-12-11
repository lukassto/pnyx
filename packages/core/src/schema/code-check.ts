// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { codeCapacity, codeLineWidth, fitCode, titleLinesOf } from '../text/code-fit';
import { highestLine, parseHighlightSpec } from '../text/highlight-spec';
import type { LineRange } from '../text/highlight-spec';
import { addCustom } from './primitives';
import type { IssueSink } from './primitives';

/** The fields of a code slide that the cross-field check reads. */
interface CodeValue {
  readonly code: string;
  readonly title?: string | undefined;
  readonly caption?: string | undefined;
  readonly highlight?: number[] | string | undefined;
  readonly callouts?: readonly { readonly lines: string }[] | undefined;
}

/**
 * Line ranges of one callout: `6`, `8,14` or `20-22`. A `|` is a step separator in `highlight`
 * and has no meaning here, so it is refused like any other stray character.
 */
export function parseCalloutLines(spec: string): readonly LineRange[] | undefined {
  if (spec.includes('|')) return undefined;
  const parsed = parseHighlightSpec(spec);
  if (!parsed.ok) return undefined;
  const ranges = parsed.groups[0] ?? [];
  return ranges.length === 0 || ranges.length > DEFAULTS.items.callouts.ranges ? undefined : ranges;
}

const codeLines = (code: string): string[] => code.replace(/\n$/, '').split('\n');

function checkHighlight(value: CodeValue, count: number, ctx: IssueSink): void {
  const { highlight } = value;
  if (typeof highlight === 'string') {
    const spec = parseHighlightSpec(highlight);
    if (!spec.ok) addCustom(ctx, 'E_SCHEMA_HIGHLIGHT_SPEC', { reason: spec.reason }, ['highlight']);
    else if (highestLine(spec.groups) > count)
      addCustom(ctx, 'E_SCHEMA_HIGHLIGHT_OUT_OF_RANGE', { line: highestLine(spec.groups), count }, [
        'highlight',
      ]);
    return;
  }
  highlight?.forEach((line, index) => {
    if (line > count)
      addCustom(ctx, 'E_SCHEMA_HIGHLIGHT_OUT_OF_RANGE', { line, count }, ['highlight', index]);
  });
}

function checkCallouts(value: CodeValue, count: number, ctx: IssueSink): void {
  value.callouts?.forEach((callout, index) => {
    const ranges = parseCalloutLines(callout.lines);
    const path = ['callouts', index, 'lines'];
    if (ranges === undefined)
      addCustom(ctx, 'E_SCHEMA_CALLOUT_LINES', { max: DEFAULTS.items.callouts.ranges }, path);
    else if (highestLine([ranges]) > count)
      addCustom(ctx, 'E_SCHEMA_CALLOUT_OUT_OF_RANGE', { line: highestLine([ranges]), count }, path);
  });
}

/** Cross-field rules of a code slide: line numbers exist, and the code fits at a readable size. */
export function checkCode(value: CodeValue, ctx: IssueSink): void {
  const lines = codeLines(value.code);
  checkHighlight(value, lines.length, ctx);
  checkCallouts(value, lines.length, ctx);
  const longest = Math.max(0, ...lines.map(codeLineWidth));
  // Past the hard limits the text check has spoken; the fit hint would only repeat it.
  if (lines.length > DEFAULTS.text.codeLines || longest > DEFAULTS.text.codeLineLength) return;
  const space = {
    titleLines: titleLinesOf(value.title),
    caption: value.caption !== undefined,
    callouts: (value.callouts?.length ?? 0) > 0,
  };
  if (fitCode({ lines: lines.length, longest, ...space }).fits) return;
  const room = codeCapacity(space);
  addCustom(
    ctx,
    'E_SCHEMA_CODE_TOO_BIG',
    { count: lines.length, longest, lines: room.lines, length: room.length },
    ['code'],
  );
}
