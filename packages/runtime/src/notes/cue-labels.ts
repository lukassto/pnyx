// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Ctx } from './ctx';

const KINDS = ['do', 'demo', 'ask', 'point', 'pause', 'time'] as const;
type CueKind = (typeof KINDS)[number];

const kindOf = (el: Element): CueKind | undefined =>
  KINDS.find((kind) => el.classList.contains(`pnx-cue-${kind}`));

/**
 * Writes the word of each cue label in the language of the page. The build leaves the argument
 * (the item number or the time) in the label, and the word goes in front of it.
 */
export function labelCues(ctx: Pick<Ctx, 't'>, root: ParentNode): void {
  for (const cue of Array.from(root.querySelectorAll('.pnx-cue'))) {
    const kind = kindOf(cue);
    const label = cue.querySelector('.pnx-cue-label');
    if (kind === undefined || label === null) continue;
    const arg = label.textContent?.trim() ?? '';
    label.textContent = arg === '' ? ctx.t(`cue.${kind}`) : `${ctx.t(`cue.${kind}`)} ${arg}`;
  }
}
