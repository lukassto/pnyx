// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { addCustom, plain, sourceText } from './primitives';
import type { IssueSink } from './primitives';

const T = DEFAULTS.text;

/** The lines of a command, without a trailing line break. */
const commandLines = (value: string): string[] => value.replace(/\n$/, '').split('\n');

/**
 * A shell command of one to three short lines, shown in monospace with a prompt. A line that
 * starts with a space continues the line before it and gets no prompt. Nothing in it is
 * interpreted, and the line limits keep it inside the narrowest card.
 */
export const commandText = sourceText(T.commandLine * T.commandLines + T.commandLines).superRefine(
  (value, ctx) => {
    const lines = commandLines(value);
    if (lines.length > T.commandLines)
      addCustom(ctx, 'E_SCHEMA_CODE_TOO_MANY_LINES', { count: lines.length, max: T.commandLines });
    lines.forEach((line, index) => {
      if (line.length > T.commandLine)
        addCustom(ctx, 'E_SCHEMA_CODE_LINE_TOO_LONG', {
          line: index + 1,
          length: line.length,
          max: T.commandLine,
        });
    });
  },
);

/** One short line of code at the foot of a card, such as `image: web:1.4.2`. Shown as written. */
export const cardCode = plain(T.cardCode);

/**
 * The lines a command may have in a row of `count` steps: all of them with the fewest steps, one
 * less for each step more, because the cards narrow and a long line wraps.
 */
export const stepCommandLines = (count: number): number =>
  Math.max(1, T.commandLines - (count - DEFAULTS.items.steps.min));

/** A ring has no room for a command, and a row gives each command fewer lines the more steps it has. */
export function checkStepCommands(
  value: { flow?: string | undefined; steps: { command?: string | undefined }[] },
  ctx: IssueSink,
): void {
  const max = stepCommandLines(value.steps.length);
  value.steps.forEach((entry, index) => {
    if (entry.command === undefined) return;
    const path = ['steps', index, 'command'];
    const count = commandLines(entry.command).length;
    if (value.flow === 'cycle')
      addCustom(ctx, 'E_SCHEMA_STEPS_CYCLE_COMMAND', { step: index + 1 }, path);
    else if (count > max && count <= T.commandLines)
      addCustom(
        ctx,
        'E_SCHEMA_STEPS_COMMAND_LINES',
        { step: index + 1, count, max, steps: value.steps.length },
        path,
      );
  });
}
