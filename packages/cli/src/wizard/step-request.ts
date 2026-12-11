// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CLI_DEFAULTS } from '../config/defaults';
import { wiz } from '../messages/wizard';
import type { Style } from '../term/style';
import { editMulti, multiText, newMulti } from './edit-multi';
import type { MultiState } from './edit-multi';
import { gutter, head, hint } from './render-parts';
import { isBack } from './step';
import type { Step } from './step';

/** The text with the caret, wrapped at `width` columns, one entry per screen row. */
function rowsOf(u: MultiState, s: Style, width: number): { rows: string[]; caretRow: number } {
  const rows: string[] = [];
  let caretRow = 0;
  u.lines.forEach((line, r) => {
    const parts: string[] = [];
    const end = Math.max(1, line.length + (r === u.row ? 1 : 0));
    for (let i = 0; i < end; i += width) parts.push(line.slice(i, i + width));
    parts.forEach((part, ci) => {
      let txt = part;
      if (r === u.row && Math.floor(u.col / width) === ci) {
        const o = u.col % width;
        caretRow = rows.length;
        txt = `${part.slice(0, o)}${s.inv(part[o] ?? ' ')}${part.slice(o + 1)}`;
      }
      rows.push(`${gutter}${r === 0 && ci === 0 ? s.mint(s.g.pointer) : ' '} ${txt}`);
    });
  });
  return { rows, caretRow };
}

/** Keeps the caret row inside a window of `win` rows. */
function windowed(rows: string[], at: number, win: number, s: Style): string[] {
  if (rows.length <= win) return rows;
  const top = Math.max(0, Math.min(at - 3, rows.length - win));
  const above = top > 0 ? [`${gutter}  ${s.dim(wiz('requestMore', { n: top }))}`] : [];
  return [...above, ...rows.slice(top, top + win - above.length)];
}

/** Step 2: what the talk is about, several lines of free text. */
export const requestStep: Step<MultiState> = {
  id: 'request',
  num: 2,
  label: 'trailRequest',
  skip: (c) => c.preset.request !== undefined,
  enter: (c) => newMulti(c.answers.request ?? ''),
  key(u, k, name, c) {
    if (isBack(k, name, false)) {
      // What was typed stays when the person steps back, so nothing is lost.
      c.answers.request = multiText(u);
      return 'back';
    }
    if (k.ctrl === true && k.name === 'e') return 'editor';
    if (editMulti(u, k, name) === 'submit') {
      c.answers.request = multiText(u);
      return 'next';
    }
    return undefined;
  },
  text: (u) => u.lines.join('\n'),
  setText(u, text) {
    Object.assign(u, newMulti(text.replace(/\s+$/, '')));
  },
  render(u, c) {
    const s = c.style;
    const empty = u.lines.length === 1 && u.lines[0] === '';
    const width = Math.max(20, c.size.cols - 6);
    const examples = [wiz('requestExample1'), wiz('requestExample2'), wiz('requestExample3')];
    const shown = empty ? undefined : rowsOf(u, s, width);
    const rows = shown
      ? shown.rows
      : [
          `${gutter}${s.mint(s.g.pointer)} ${s.inv((examples[0] ?? '').slice(0, 1))}${s.dim((examples[0] ?? '').slice(1))}`,
          ...examples.slice(1).map((l) => `${gutter}  ${s.dim(l)}`),
        ];
    return [
      ...head(s, 2, 'requestHead', 'requestSub'),
      ...windowed(rows, shown?.caretRow ?? 0, CLI_DEFAULTS.wizard.requestRows, s),
      hint(s, wiz('requestHint')),
    ];
  },
};
