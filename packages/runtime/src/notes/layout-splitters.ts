// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { SPLIT, fitSplitX } from '../logic/layout';
import type { Ctx } from './ctx';
import type { LayoutControl } from './layout-control';

const snap = (percent: number): number => Math.round(percent / SPLIT.step) * SPLIT.step;

/** Where the pointer puts the preview width, in percent of the grid, from the side it sits on. */
function widthAt(ctx: Ctx, clientX: number): number {
  const { grid } = ctx.layout;
  const box = grid.getBoundingClientRect();
  const style = ctx.env.win.getComputedStyle(grid);
  const left = box.left + (parseFloat(style.paddingLeft) || 0);
  const width =
    box.width - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0);
  if (width <= 0) return SPLIT.xMin;
  const from =
    ctx.settings.get('previewSide') === 'right' ? left + width - clientX : clientX - left;
  return fitSplitX(snap((from / width) * 100), width);
}

/** Where the pointer puts the next slide height, in percent of the side column. */
function heightAt(ctx: Ctx, clientY: number): number {
  const box = ctx.layout.grid.querySelector('.pnx-col-side')?.getBoundingClientRect();
  if (!box || box.height <= 0) return SPLIT.yMin;
  const percent = snap(((clientY - box.top) / box.height) * 100);
  return Math.max(SPLIT.yMin, Math.min(SPLIT.yMax, percent));
}

/**
 * Make the two handles work: drag (snapping to steps), the arrow keys (Shift for two steps, Home
 * and End for the ends) and Enter or a double click to go back to the default. Dragging toasts once,
 * on release, with undo.
 */
export function bindSplitters(ctx: Ctx, control: LayoutControl): void {
  const { t, layout, settings } = ctx;
  const handles = [
    ['x', layout.splitters.x],
    ['y', layout.splitters.y],
  ] as const;
  for (const [axis, el] of handles) {
    // The orientation is that of the line: the line between the columns is vertical.
    el.setAttribute('role', 'separator');
    el.setAttribute('aria-orientation', axis === 'x' ? 'vertical' : 'horizontal');
    el.setAttribute('aria-label', t(axis === 'x' ? 'layout.splitX' : 'layout.splitY'));
    el.tabIndex = 0;
    let before: ReturnType<LayoutControl['snapshot']> | null = null;
    let last = '';
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      el.classList.add('is-drag');
      before = control.snapshot();
      last = '';
    });
    el.addEventListener('pointermove', (e) => {
      if (before === null) return;
      const value = axis === 'x' ? widthAt(ctx, e.clientX) : heightAt(ctx, e.clientY);
      if (String(value) === last) return;
      last = String(value);
      control.setSplit(axis, value);
    });
    const end = (): void => {
      if (before === null) return;
      el.classList.remove('is-drag');
      if (last !== '') control.endDrag(axis, before);
      before = null;
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('dblclick', () => control.resetSplit(axis));
    el.addEventListener('keydown', (e) => {
      // Arrow keys move the slides, so a handle that took one must keep it from the page.
      const grow = axis === 'x' ? 'ArrowRight' : 'ArrowDown';
      const shrink = axis === 'x' ? 'ArrowLeft' : 'ArrowUp';
      const away = axis === 'x' && settings.get('previewSide') === 'right' ? -1 : 1;
      const times = e.shiftKey ? SPLIT.big : 1;
      if (e.key === grow) control.nudge(axis, away === 1 ? 1 : -1, times);
      else if (e.key === shrink) control.nudge(axis, away === 1 ? -1 : 1, times);
      else if (e.key === 'Home') control.edge(axis, 'min');
      else if (e.key === 'End') control.edge(axis, 'max');
      else if (e.key === 'Enter') control.resetSplit(axis);
      else return;
      e.preventDefault();
      e.stopPropagation();
    });
  }
}
