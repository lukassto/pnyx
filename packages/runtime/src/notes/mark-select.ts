// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Overlay } from '../dom/ink';
import type { Ctx } from './ctx';
import { listen } from './listen';
import type { MarkActions } from './mark-actions';
import { createMarkMenu } from './mark-menu';
import { PRESENT } from '../config/present';

export interface MarkSelect {
  selected(): string | null;
  /** Deselect. True when something was selected, so Esc stops there. */
  clear(): boolean;
  /** Delete the selected mark. True when there was one. */
  removeSelected(): boolean;
  stop(): void;
}

const idOf = (e: Event): string | null =>
  (e.target as Element).closest('.pnx-mark')?.getAttribute('data-id') ?? null;

/**
 * Ways to delete a mark on the preview: the round x that shows on hover or selection, click then
 * Delete, a long press for touch, and a context menu. All of them go through `actions.remove`,
 * which tells the deck at once and offers undo. A mark that is gone is deselected.
 */
export function bindMarkSelect(ctx: Ctx, overlay: Overlay, actions: MarkActions): MarkSelect {
  const { env, session } = ctx;
  const { doc } = env;
  let id: string | null = null;
  let press: (() => void) | null = null;
  const menu = createMarkMenu(ctx);
  const select = (next: string | null): void => {
    id = next;
    overlay.select(next);
  };
  const drop = (target: string): void => {
    select(null);
    menu.close();
    actions.remove(target);
  };
  const onDown = (e: PointerEvent): void => {
    const x = (e.target as Element).closest('.pnx-mark-x');
    const mark = idOf(e);
    if (!x && mark === null) return;
    // The pen and the marks tool must not start a stroke or a pin on top of a mark.
    e.stopPropagation();
    if (x || e.button > 0) return;
    select(mark);
    press = env.clock.after(PRESENT.longPressMs, () => mark && drop(mark));
  };
  const cancelPress = (): void => {
    press?.();
    press = null;
  };
  const onClick = (e: Event): void => {
    const x = (e.target as Element).closest('.pnx-mark-x');
    const target = x?.getAttribute('data-for');
    if (target) drop(target);
  };
  const onMenu = (e: MouseEvent): void => {
    const mark = idOf(e);
    if (mark === null) return;
    e.preventDefault();
    select(mark);
    menu.close();
    menu.open({ x: e.clientX, y: e.clientY }, () => drop(mark));
  };
  const away = (e: Event): void => {
    const el = e.target as Element;
    if (el.closest('.pnx-ctx')) return;
    menu.close();
    if (!el.closest('.pnx-mark, .pnx-mark-x, .pnx-mrow')) select(null);
  };
  const unsub = session.on(() => {
    if (id !== null && session.state().dead[id] === true) select(null);
  });
  const stopOverlay = listen(overlay.el, [
    ['pointerdown', onDown],
    ['pointermove', cancelPress],
    ['pointerup', cancelPress],
    ['click', onClick],
    ['contextmenu', onMenu],
  ]);
  doc.addEventListener('pointerdown', away, true);
  return {
    selected: () => id,
    clear: () => {
      const was = id !== null || menu.isOpen();
      menu.close();
      select(null);
      return was;
    },
    removeSelected: () => {
      if (id === null) return false;
      drop(id);
      return true;
    },
    stop: () => {
      unsub();
      stopOverlay();
      doc.removeEventListener('pointerdown', away, true);
      menu.close();
    },
  };
}
