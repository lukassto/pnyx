// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import type { Ctx } from './ctx';

/**
 * The "Demo open" chip. It shows while the deck page has a demo open, and a click closes it. The
 * speaker page never opens a frame or a window itself: it reads and writes the shared flag only.
 */
export function createDemoChip(ctx: Ctx): void {
  const { t, session } = ctx;
  const chip = h(
    ctx.env.doc,
    'button',
    {
      type: 'button',
      class: 'pnx-demo-chip',
      hidden: true,
      title: t('media.demoOpenHint'),
    },
    t('media.demoOpen'),
  );
  chip.addEventListener('click', () => session.demo(false));
  ctx.layout.slots.blank.append(chip);
  session.on((e) => {
    if (e.t === 'state') chip.hidden = !session.state().demo.v;
  });
}
