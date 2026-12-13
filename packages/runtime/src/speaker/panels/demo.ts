// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { el } from '../kit/dom';
import type { Ui } from '../ui';

/** The "Demo open" chip over the current slide. */
export interface DemoChip {
  readonly el: HTMLElement;
  /** Show the chip while the deck page has a demo open. */
  readonly paint: (open: boolean) => void;
}

/**
 * The chip shows while the deck page has a demo open, and a click closes the demo. The speaker
 * page never opens a frame or a window itself: it reads and writes the shared flag only.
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
  chip.hidden = true;
  return {
    el: chip,
    paint: (open) => {
      chip.hidden = !open;
    },
  };
}
