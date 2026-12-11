// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import type { Zone } from '../logic/dock';
import { type Box, pageEdgeAt, previewBox, zoneAt } from '../logic/dock-zone';
import type { PanelId } from '../logic/layout-tree';
import type { Ctx } from './ctx';

/** A pointer travels this far before a press on a grip becomes a drag, so clicks stay clicks. */
const DRAG_PX = 6;

interface Drop {
  readonly target: PanelId | null;
  readonly zone: Zone;
}

const boxOf = (el: Element): Box => {
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height };
};

/** The area under the point and the zone in it, or the page edge. Null over the panel's own area. */
function dropAt(ctx: Ctx, panel: PanelId, x: number, y: number): { drop: Drop; box: Box } | null {
  const { layout } = ctx;
  const page = layout.root.hasAttribute('data-pnx-docked') ? layout.dock : layout.grid;
  const pageBox = boxOf(page);
  const edge = pageEdgeAt(x, y, pageBox);
  if (edge !== null)
    return { drop: { target: null, zone: edge }, box: previewBox(pageBox, edge, true) };
  for (const el of layout.root.querySelectorAll<HTMLElement>('[data-pnx-area]')) {
    const box = boxOf(el);
    if (box.width === 0 || x < box.left || x > box.left + box.width) continue;
    if (y < box.top || y > box.top + box.height) continue;
    const panels = (el.getAttribute('data-pnx-area') ?? '').split(' ') as PanelId[];
    const target = panels.find((p) => p !== panel && p !== 'tools') ?? null;
    if (target === null) return null;
    const zone = zoneAt(x, y, box);
    return { drop: { target, zone }, box: previewBox(box, zone, false) };
  }
  return null;
}

/** The translucent rectangle of where a panel lands and the label that follows the pointer. */
function overlays(doc: Document): { shade: HTMLElement; ghost: HTMLElement } {
  const shade = h(doc, 'div', { class: 'pnx-dropzone', hidden: true });
  const ghost = h(doc, 'div', { class: 'pnx-drag-ghost', hidden: true });
  doc.body.append(shade, ghost);
  return { shade, ghost };
}

/** Put the rectangle over the box where the panel would land. */
function placeShade(shade: HTMLElement, box: Box | null, zone: Zone): void {
  shade.hidden = box === null;
  if (box === null) return;
  Object.assign(shade.style, {
    left: `${box.left}px`,
    top: `${box.top}px`,
    width: `${box.width}px`,
    height: `${box.height}px`,
  });
  shade.setAttribute('data-zone', zone);
}

/**
 * Drag and drop of panels with pointer events, so mouse, pen and touch work alike. A grip (any
 * `[data-panel]` inside `.pnx-grip` or a draggable tab) starts it; translucent rectangles show where
 * the panel lands; release docks it, Escape cancels. A double click on a grip maximises the panel.
 */
export function bindDockDrag(
  ctx: Ctx,
  on: {
    move(panel: PanelId, target: PanelId | null, zone: Zone): boolean;
    maximize(panel: PanelId): void;
  },
): () => void {
  const { env, t, layout, toast } = ctx;
  const { doc } = env;
  const { shade, ghost } = overlays(doc);
  let drag: { panel: PanelId; x: number; y: number; on: boolean; drop: Drop | null } | null = null;

  const end = (commit: boolean): void => {
    if (drag === null) return;
    const { panel, on: dragging, drop } = drag;
    drag = null;
    shade.hidden = true;
    ghost.hidden = true;
    layout.root.removeAttribute('data-pnx-dragging');
    if (!dragging) return;
    if (!commit) return void toast.show(t('toast.dragCancelled'));
    if (drop === null || !on.move(panel, drop.target, drop.zone))
      toast.show(t('toast.dragNowhere'));
  };
  const down = (e: PointerEvent): void => {
    const grip = (e.target as Element | null)?.closest?.<HTMLElement>('[data-drag-panel]');
    if (!grip || e.button !== 0) return;
    drag = {
      panel: grip.getAttribute('data-drag-panel') as PanelId,
      x: e.clientX,
      y: e.clientY,
      on: false,
      drop: null,
    };
  };
  const move = (e: PointerEvent): void => {
    if (drag === null) return;
    if (!drag.on) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < DRAG_PX) return;
      drag.on = true;
      layout.root.setAttribute('data-pnx-dragging', drag.panel);
      ghost.textContent = t(`dock.panel.${drag.panel}`);
      ghost.hidden = false;
    }
    e.preventDefault();
    // The label stays inside the window, on the left of the pointer near the right edge.
    const room = env.win.innerWidth - ghost.offsetWidth - 8;
    const x = e.clientX + 12 > room ? e.clientX - ghost.offsetWidth - 12 : e.clientX + 12;
    ghost.style.transform = `translate(${x}px, ${e.clientY + 12}px)`;
    const hit = dropAt(ctx, drag.panel, e.clientX, e.clientY);
    drag.drop = hit?.drop ?? null;
    placeShade(shade, hit?.box ?? null, hit?.drop.zone ?? 'center');
  };
  const up = (): void => end(true);
  const key = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape' || drag?.on !== true) return;
    e.preventDefault();
    e.stopPropagation();
    end(false);
  };
  const dbl = (e: MouseEvent): void => {
    const grip = (e.target as Element | null)?.closest?.<HTMLElement>('[data-drag-panel]');
    // The tabs of the notes switch on a click, so only the grips and the frame tabs maximise.
    if (grip && !grip.classList.contains('pnx-tab'))
      on.maximize(grip.getAttribute('data-drag-panel') as PanelId);
  };
  // The page listens, not each grip, so grips drawn later by the dock work without wiring.
  layout.root.addEventListener('pointerdown', down);
  layout.root.addEventListener('dblclick', dbl);
  env.win.addEventListener('pointermove', move, { passive: false });
  env.win.addEventListener('pointerup', up);
  env.win.addEventListener('pointercancel', () => end(false));
  env.win.addEventListener('keydown', key, true);
  return () => {
    layout.root.removeEventListener('pointerdown', down);
    layout.root.removeEventListener('dblclick', dbl);
    env.win.removeEventListener('pointermove', move);
    env.win.removeEventListener('pointerup', up);
    env.win.removeEventListener('keydown', key, true);
    shade.remove();
    ghost.remove();
  };
}
