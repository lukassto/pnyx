// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { fill } from '@pnyx/app';
import type { Problem } from '@pnyx/app';
import { ui } from '../messages/ui';
import { term } from '../messages/term';
import { clip, pad, visibleLength } from './style';
import type { Style } from './style';
import { elapsed, wrap } from './text';

/** What every block needs: the style with its glyphs and the width to stay inside. */
export interface Paint {
  readonly s: Style;
  readonly width: number;
}

export type Status = 'ok' | 'warn' | 'fail' | 'info';

const INDENT = '  ';

/** The coloured status glyph: the accent for done, amber for a warning, red for a failure. */
export function mark(p: Paint, status: Status): string {
  const { s } = p;
  if (status === 'ok') return s.mint(s.g.ok);
  if (status === 'warn') return s.warn(s.g.warn);
  if (status === 'fail') return s.err(s.g.fail);
  return s.dim(s.g.info);
}

/** Where a problem is: file, slide, field path and line, joined by the dot glyph. */
function where(p: Problem, dot: string): string {
  const parts: string[] = [];
  if (p.file !== undefined) parts.push(p.file);
  if (p.slide !== undefined) parts.push(fill(ui('problemSlide'), { n: p.slide }));
  if (p.path !== '') parts.push(p.path);
  if (p.line !== undefined) parts.push(fill(ui('problemLine'), { n: p.line }));
  return parts.join(` ${dot} `);
}

/**
 * One problem as a block: the message first, then the code and the place, dim, then the fix
 * after an arrow, last, because the last line is the one people act on.
 */
export function problemBlock(p: Paint, problem: Problem): string[] {
  const { s } = p;
  const inner = p.width - INDENT.length;
  const status: Status = problem.severity === 'error' ? 'fail' : 'warn';
  const message = wrap(problem.message, inner);
  const head = message[0] ?? '';
  const meta = [problem.code, where(problem, s.g.dot)].filter((x) => x !== '').join('  ');
  const lines = [
    `${mark(p, status)} ${s.bold(head)}`,
    ...message.slice(1).map((l) => `${INDENT}${l}`),
    `${INDENT}${s.dim(clip(meta, inner, s.g.ellipsis))}`,
  ];
  if (problem.fix !== undefined && problem.fix !== '') {
    const fix = wrap(problem.fix, inner - 2);
    lines.push(
      `${INDENT}${s.mint(s.g.arrow)} ${fix[0] ?? ''}`,
      ...fix.slice(1).map((l) => `${INDENT}  ${l}`),
    );
  }
  return lines;
}

/** Problems as blocks with a blank line between them, at most `max`, then one line for the rest. */
export function problemBlocks(
  p: Paint,
  problems: readonly Problem[],
  max = Number.POSITIVE_INFINITY,
  command = '',
): string[] {
  const shown = problems.slice(0, max);
  const lines = shown.flatMap((x, i) => [...(i > 0 ? [''] : []), ...problemBlock(p, x)]);
  const rest = problems.length - shown.length;
  if (rest > 0)
    lines.push(
      '',
      `${p.s.dim(p.s.g.ellipsis)} ${p.s.dim(term('moreProblems', { count: rest, command }))}`,
    );
  return lines;
}

/** `✓ Built 9 files into dist  0.4s`: the result of a command in one line, with its run time when it took a while. */
export function resultLine(p: Paint, status: Status, text: string, ms?: number): string {
  const time = ms === undefined ? '' : `  ${p.s.dim(elapsed(ms))}`;
  return clip(`${mark(p, status)} ${p.s.bold(text)}${time}`, p.width, p.s.g.ellipsis);
}

/** Label and value pairs in aligned columns. The value is cut to the width, never wrapped. */
export function table(
  p: Paint,
  rows: readonly (readonly [string, string])[],
  indent = INDENT,
): string[] {
  const left = Math.max(0, ...rows.map(([l]) => visibleLength(l)));
  return rows.map(([l, r]) =>
    clip(`${indent}${p.s.dim(pad(l, left))}  ${r}`, p.width, p.s.g.ellipsis),
  );
}

/** `d deck · p presenter · q quit`: the keys bold, their words dim. */
export function keyHints(p: Paint, keys: readonly (readonly [string, string])[]): string {
  const { s } = p;
  const parts = keys.map(([k, label]) => `${s.bold(k)} ${s.dim(label)}`);
  return clip(`${INDENT}${parts.join(s.dim(` ${s.g.dot} `))}`, p.width, s.g.ellipsis);
}

/** `◆ pnyx dev  deck.md`: the first line of a screen that stays open. */
export function header(p: Paint, title: string, detail = ''): string {
  const { s } = p;
  const tail = detail === '' ? '' : `  ${s.dim(detail)}`;
  return clip(`${s.mint(s.g.step)} ${s.bold(title)}${tail}`, p.width, s.g.ellipsis);
}

/** A rounded box around `lines`, as wide as the widest line, never wider than the width. */
export function box(p: Paint, lines: readonly string[], title = ''): string[] {
  const { s } = p;
  const [tl, tr, bl, br] = s.g.box;
  const inner = Math.min(
    p.width - 4,
    Math.max(visibleLength(title) + 2, ...lines.map((l) => visibleLength(l))),
  );
  const rule = (n: number): string => s.g.rule.repeat(Math.max(0, n));
  const top =
    title === ''
      ? s.dim(`${tl}${rule(inner + 2)}${tr}`)
      : `${s.dim(`${tl}${rule(1)}`)} ${s.bold(title)} ${s.dim(`${rule(inner - visibleLength(title) - 1)}${tr}`)}`;
  const body = lines.map((l) => {
    const cut = clip(l, inner, s.g.ellipsis);
    return `${s.dim(s.g.bar)} ${pad(cut, inner)} ${s.dim(s.g.bar)}`;
  });
  return [top, ...body, s.dim(`${bl}${rule(inner + 2)}${br}`)];
}

/** The commands to run next under a dim head, each after the arrow glyph. */
export function nextLines(p: Paint, steps: readonly string[]): string[] {
  if (steps.length === 0) return [];
  const { s } = p;
  return [
    `${INDENT}${s.dim(term('nextHead'))}`,
    ...steps.map((x) => clip(`${INDENT}${s.mint(s.g.arrow)} ${x}`, p.width, s.g.ellipsis)),
  ];
}
