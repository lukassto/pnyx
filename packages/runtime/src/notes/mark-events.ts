// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Overlay } from '../dom/ink';
import type { MarksUi } from './marks-ui';

/** Pins, boxes and list rows light up together when the pointer is over one of them. */
export function bindMarkEvents(overlay: Overlay, marksUi: MarksUi): void {
  const markOf = (e: Event): string | null =>
    (e.target as Element).closest('.pnx-mark')?.getAttribute('data-id') ?? null;
  const light = (id: string | null): void => {
    overlay.highlight(id);
    marksUi.hover(id);
  };
  overlay.el.addEventListener('pointerover', (e) => light(markOf(e)));
  overlay.el.addEventListener('pointerout', () => light(null));
}
