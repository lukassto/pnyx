// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CLI_DEFAULTS } from '../config/defaults';
import { wiz } from '../messages/wizard';
import type { WizardKey } from '../messages/wizard';
import type { Style } from '../term/style';

const G = CLI_DEFAULTS.wizard.indent;

export const gutter = G;

/** The dim hint line under a question. The `  ·  ` separators of the text are tightened. */
export const hint = (s: Style, text: string): string =>
  G + s.dim(text.replaceAll('  ·  ', ` ${s.g.dot} `).replaceAll(' · ', ` ${s.g.dot} `));

/** "1/4  Talk title" and an optional dim sub line. */
export function head(s: Style, num: number, title: WizardKey, sub?: WizardKey): string[] {
  const step = wiz('stepOf', { n: num, total: CLI_DEFAULTS.wizard.steps });
  return [
    `${G}${s.mint(s.g.step)} ${s.bold(wiz(title))}  ${s.dim(step)}`,
    ...(sub === undefined ? [] : [`${G}${s.dim(wiz(sub))}`]),
  ];
}

/** A text with the caret drawn as inverse video, or the placeholder when empty. */
export function caret(s: Style, text: string, pos: number, placeholder?: string): string {
  if (text === '' && placeholder !== undefined && placeholder !== '')
    return `${s.inv(placeholder.slice(0, 1))}${s.dim(placeholder.slice(1))}`;
  return `${text.slice(0, pos)}${s.inv(text[pos] ?? ' ')}${text.slice(pos + 1)}`;
}

export const warnLine = (s: Style, text: string): string =>
  `${G}${s.warn(s.g.warn)} ${s.warn(text)}`;
