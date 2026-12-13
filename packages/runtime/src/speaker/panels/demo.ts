// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { el } from '../kit/dom';
import type { Ui } from '../ui';

/** The "Demo open" chip over the current slide. */
export interface DemoChip {
  readonly el: HTMLElement;
  /** Show the chip while the deck page has a demo open. */
  readonly paint: (open: boolean) => void;
  /** Stop following the session. */
  readonly stop: () => void;
}

/**
 * The chip shows while the deck page has a demo open, and a click closes the demo. The speaker
 * page never opens a frame or a window itself: it reads and writes the shared flag only. The chip
 * follows the session on its own, so nothing else that redraws the page can keep it stale.
 */
export function createDemoChip(ui: Ui): DemoChip {
  const { doc, t, session } = ui;
  const chip = el(
    doc,
    'button',
    {
      type: 'button',
      class: 'pnx-ui-demo pnx-demo-chip',
      'data-tip': t('media.demoOpenHint'),
      onclick: () => session.demo(false),
    },
    t('media.demoOpen'),
  );
  const paint = (open: boolean): void => {
    chip.hidden = !open;
  };
  paint(session.state().demo.v);
  const stop = session.on((e) => {
    if (e.t === 'state') paint(session.state().demo.v);
  });
  return { el: chip, paint, stop };
}
