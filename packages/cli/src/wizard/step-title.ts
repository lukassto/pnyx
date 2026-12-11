// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CLI_DEFAULTS } from '../config/defaults';
import { wiz } from '../messages/wizard';
import { editLine, newLine } from './edit-line';
import type { LineState } from './edit-line';
import { caret, gutter, head, hint, warnLine } from './render-parts';
import { isBack } from './step';
import type { Step } from './step';

/** Step 1: the title in plain text. Empty is fine, the agent can name the talk. */
export const titleStep: Step<LineState> = {
  id: 'title',
  num: 1,
  label: 'trailTitle',
  skip: (c) => c.preset.title !== undefined,
  enter: (c) => newLine(c.answers.title ?? ''),
  key(u, k, name, c) {
    if (isBack(k, name, false)) return 'back';
    u.err = null;
    if (name === 'return') {
      const v = u.buf.trim();
      if (v.length > CLI_DEFAULTS.wizard.titleMax) {
        u.err = wiz('titleLong', { max: CLI_DEFAULTS.wizard.titleMax });
        return undefined;
      }
      c.answers.title = v;
      return 'next';
    }
    editLine(u, k, name);
    return undefined;
  },
  render: (u, c) => [
    ...head(c.style, 1, 'titleHead'),
    `${gutter}${c.style.mint(c.style.g.pointer)} ${caret(c.style, u.buf, u.pos, wiz('titlePlaceholder'))}`,
    ...(u.err === null ? [] : [warnLine(c.style, u.err)]),
    hint(c.style, u.buf === '' ? wiz('titleHint') : 'Enter continue  ·  Esc back'),
  ],
};
