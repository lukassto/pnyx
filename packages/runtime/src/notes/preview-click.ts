// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { PRESENT } from '../config/present';
import type { Ctx } from './ctx';
import type { DrawState } from './draw';
import type { Preview } from './preview';

/**
 * Optional click to advance on the speaker preview (the "Deck and preview" choice of the Click to
 * advance setting). Only with no tool in hand, never on a mark, and a drag is not a click.
 */
export function bindPreviewClick(ctx: Ctx, preview: Preview, draw: DrawState): () => void {
  const { session, settings } = ctx;
  let from: [number, number] | null = null;
  const down = (e: PointerEvent): void => void (from = [e.clientX, e.clientY]);
  const up = (e: PointerEvent): void => {
    const start = from;
    from = null;
    if (
      !start ||
      settings.get('clickAdvance') !== 'both' ||
      draw.tool !== 'none' ||
      e.button !== 0 ||
      (e.target as Element).closest('.pnx-mark') ||
      Math.hypot(e.clientX - start[0], e.clientY - start[1]) > PRESENT.clickDragPx
    )
      return;
    const box = preview.viewport.getBoundingClientRect();
    const back = e.clientX < box.left + box.width * PRESENT.clickBackShare;
    session.go({ t: back ? 'prev' : 'next' });
  };
  preview.viewport.addEventListener('pointerdown', down);
  preview.viewport.addEventListener('pointerup', up);
  return () => {
    preview.viewport.removeEventListener('pointerdown', down);
    preview.viewport.removeEventListener('pointerup', up);
  };
}
