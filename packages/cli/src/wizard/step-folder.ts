// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { wiz } from '../messages/wizard';
import { freeDir } from './folder';
import { gutter, hint, warnLine } from './render-parts';
import { isBack, LIST_KEYS } from './step';
import type { Step, StepContext } from './step';

export interface FolderUi {
  idx: number;
}

/** Only asked when the folder made from the title already has files. */
const needsFolderQuestion = (c: StepContext): boolean =>
  c.answers.dirChoice === undefined &&
  c.preset.dir === undefined &&
  c.deps.dirState(c.dir()) === 'nonempty';

/** The short question about a folder that already has files. Not numbered. */
export const folderStep: Step<FolderUi> = {
  id: 'folder',
  num: 0,
  label: 'trailTitle',
  skip: (c) => !needsFolderQuestion(c),
  enter: () => ({ idx: 0 }),
  key(u, k, name, c) {
    if (isBack(k, name, true)) return 'back';
    const move = LIST_KEYS[k.ch ?? ''] ?? name;
    if (move === 'up') u.idx = Math.max(0, u.idx - 1);
    else if (move === 'down') u.idx = Math.min(2, u.idx + 1);
    else if (name === 'return') {
      if (u.idx === 2) return 'cancel';
      c.answers.dirChoice = u.idx === 0 ? 'rename' : 'use';
      return 'next';
    }
    return undefined;
  },
  render(u, c) {
    const s = c.style;
    const dir = c.dir();
    const options = [
      wiz('collisionRename', { dir: freeDir(dir, c.deps.dirState) }),
      wiz('collisionUse', { dir }),
      wiz('collisionCancel'),
    ];
    return [
      warnLine(s, wiz('collisionTitle', { dir })),
      ...options.map((o, i) => `${gutter}${i === u.idx ? s.mint(`› ${o}`) : `  ${o}`}`),
      hint(s, wiz('collisionHint')),
    ];
  },
};
