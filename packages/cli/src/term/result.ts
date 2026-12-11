// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Problem } from '@pnyx/app';
import { APP_DEFAULTS } from '@pnyx/app';
import { CLI_DEFAULTS } from '../config/defaults';
import { mark, nextLines, problemBlocks, resultLine, table } from './blocks';
import { wrap } from './text';
import type { Paint, Status } from './blocks';
import { clip } from './style';

/** One line of a check list, as `doctor` prints it. */
interface RichCheck {
  readonly status: Status;
  readonly label: string;
  readonly detail: string;
  readonly fix?: string | undefined;
}

/**
 * The result of a command for a person at a terminal. When stdout is a terminal it is printed
 * instead of the plain lines, which stay the same for pipes, scripts and tests.
 */
export interface Rich {
  readonly title: string;
  readonly status?: Status;
  /** Label and value pairs under the title. */
  readonly rows?: readonly (readonly [string, string])[];
  /** Commands or steps to run next. */
  readonly next?: readonly string[];
  /** A check list above the title. */
  readonly checks?: readonly RichCheck[];
  /** Show every warning in full, as `lint` does, instead of the first few. */
  readonly allWarnings?: boolean;
}

const INDENT = '  ';

function checkLines(p: Paint, checks: readonly RichCheck[]): string[] {
  const width = Math.max(0, ...checks.map((c) => Array.from(c.label).length));
  return checks.flatMap((c) => {
    const head = `${mark(p, c.status)} ${c.label.padEnd(width)}  ${p.s.dim(c.detail)}`;
    const fix =
      c.fix === undefined
        ? []
        : wrap(c.fix, p.width - 4).map(
            (l, i) => `${INDENT}${i === 0 ? `${p.s.mint(p.s.g.arrow)} ` : '  '}${l}`,
          );
    return [clip(head, p.width, p.s.g.ellipsis), ...fix];
  });
}

/** The result block: the check list, the result line with the run time, the rows and the next steps. */
export function richLines(p: Paint, rich: Rich, ms: number): string[] {
  const time = ms >= CLI_DEFAULTS.term.showElapsedFromMs ? ms : undefined;
  const checks = rich.checks === undefined ? [] : [...checkLines(p, rich.checks), ''];
  const rows = rich.rows === undefined ? [] : table(p, rich.rows);
  const next = rich.next === undefined ? [] : nextLines(p, rich.next);
  return [
    ...checks,
    resultLine(p, rich.status ?? 'ok', rich.title, time),
    ...rows,
    ...(next.length > 0 ? ['', ...next] : []),
  ];
}

/** Warnings after a result, or errors after a failure, as blocks. Long lists end with a count and a hint. */
export function problemLines(p: Paint, problems: readonly Problem[], all: boolean): string[] {
  const max = all ? Number.POSITIVE_INFINITY : CLI_DEFAULTS.term.maxProblems;
  return problemBlocks(p, problems, max, `${APP_DEFAULTS.bin} lint`);
}
