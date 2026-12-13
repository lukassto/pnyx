// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { el, kbds } from '../kit/dom';
import type { Ui } from '../ui';
import type { Ctl, CtlInput } from './types';

/** The keys of the speaker page as `src/logic/keys.ts` maps them: label key and the keys, space separated. */
const SHORTCUTS: readonly (readonly [string, string])[] = [
  ['next', 'Right'],
  ['prev', 'Left'],
  ['tools1', 'P L D'],
  ['tools2', 'H E M'],
  ['colours', '1 2 3 4'],
  ['undo', 'Z Shift+Z'],
  ['blank', 'B W'],
  ['overview', 'G'],
  ['clearMarks', 'Shift+Del'],
  ['clear', 'C'],
  ['timer', 'T'],
  ['palette', 'Ctrl+K'],
  ['settings', ','],
  ['layout', 'Shift+L'],
  ['layoutWin', 'Shift+Alt+L'],
  ['pinned', 'Alt+1 to Alt+9'],
  ['theme', 'Shift+D'],
  ['font', '+ - 0'],
  ['timerReset', 'Shift+T'],
  ['black', 'B .'],
  ['fullscreen', 'F'],
  ['help', '?'],
];

/** The list of shortcuts in two columns, also the body of the shortcut sheet. */
export function keysList(ui: Ui): HTMLElement {
  const { doc, t } = ui;
  return el(
    doc,
    'div',
    { class: 'pnx-ui-keys' },
    SHORTCUTS.map(([k, keys]) =>
      el(
        doc,
        'div',
        {},
        el(doc, 'span', {}, t(`ui.settings.key.${k}`)),
        el(doc, 'span', {}, kbds(doc, keys)),
      ),
    ),
  );
}

/** The Shortcuts row of the settings. */
export const keysCtl = ({ ui }: CtlInput): Ctl => ({ el: keysList(ui) });
