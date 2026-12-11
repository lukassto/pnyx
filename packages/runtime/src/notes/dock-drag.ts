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
  /** A place among the tabs of the target's area, for a drop on its tab bar. */
  readonly index?: number;
}

/** How far around a tab bar a drop still counts as on it, in pixels. */
const BAR_MARGIN = 6;

/** A drop on the tab bar of a frame: the place among its tabs and a thin marker where the tab goes. */
function tabDrop(ctx: Ctx, panel: PanelId, x: number, y: number): { drop: Drop; box: Box } | null {
  for (const head of ctx.layout.dock.querySelectorAll<HTMLElement>('.pnx-dframe-head')) {
    const b = head.getBoundingClientRect();
    if (x < b.left || x > b.right || y < b.top - BAR_MARGIN || y > b.bottom + BAR_MARGIN) continue;
    const area = (head.parentElement?.getAttribute('data-pnx-area') ?? '').split(' ') as PanelId[];
    const target = area.find((p) => p !== panel);
    if (target === undefined) return null;
    const tabs = [...head.querySelectorAll<HTMLElement>('.pnx-dframe-tab')].filter(
      (tab) => tab.getAttribute('data-drag-panel') !== panel,
    );
    const rects = tabs.map((tab) => tab.getBoundingClientRect());
    const index = rects.filter((r) => r.left + r.width / 2 < x).length;
    const at = index < rects.length ? rects[index]!.left : (rects.at(-1)?.right ?? b.left);
    // The tab goes among the others; its place in the area counts the panels that have no tab too.
    const order = area.filter((p) => p !== panel);
    const before = tabs[index]?.getAttribute('data-drag-panel') as PanelId | undefined;
    const place = before === undefined ? order.length : order.indexOf(before);
    return {
      drop: { target, zone: 'center', index: place },
      box: { left: at - 2, top: b.top + 4, width: 4, height: b.height - 8 },
    };
  }
  return null;
}

const boxOf = (el: Element): Box => {
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height };
};

/** Areas are hit with this margin, so the gutter between two of them still finds one. */
const HIT_MARGIN = 9;
/** A zone holds until the pointer is this far into the next one, so a drop never flickers at a border. */
const HOLD_PX = 10;

/** The areas that can take a drop: the frames of a docked page, or the columns of the grid. */
function areasOf(ctx: Ctx): HTMLElement[] {
  const { layout } = ctx;
  const docked = layout.root.hasAttribute('data-pnx-docked');
  const sel = docked ? '.pnx-dock .pnx-dframe' : '.pnx-grid [data-pnx-area]';
  return [...layout.root.querySelectorAll<HTMLElement>(sel)].filter(
    (el) => el.getBoundingClientRect().width > 0,
  );
}

/** The zone at the point, or the one before while the point is still within `HOLD_PX` of it. */
function heldZone(x: number, y: number, box: Box, prev: Drop | null, target: PanelId): Zone {
  const zone = zoneAt(x, y, box);
  const held = prev?.target === target ? prev.zone : null;
  if (held === null || held === zone) return zone;
  const near = [
    [HOLD_PX, 0],
    [-HOLD_PX, 0],
    [0, HOLD_PX],
    [0, -HOLD_PX],
  ].some(([dx, dy]) => zoneAt(x + dx!, y + dy!, box) === held);
  return near ? held : zone;
}

/** The area under the point and the zone in it, or the page edge. Null over the panel's own area. */
function dropAt(
  ctx: Ctx,
  panel: PanelId,
  x: number,
  y: number,
  prev: Drop | null,
): { drop: Drop; box: Box } | null {
  const { layout } = ctx;
  const page = layout.root.hasAttribute('data-pnx-docked') ? layout.dock : layout.grid;
  const pageBox = boxOf(page);
  // A tab bar wins over the page edge it may touch: a drop there is meant as a tab.
  const onBar = layout.root.hasAttribute('data-pnx-docked') ? tabDrop(ctx, panel, x, y) : null;
  if (onBar !== null) return onBar;
  const edge = pageEdgeAt(x, y, pageBox);
  if (edge !== null)
    return { drop: { target: null, zone: edge }, box: previewBox(pageBox, edge, true) };
  let best: { el: HTMLElement; d: number } | null = null;
  for (const el of areasOf(ctx)) {
    const b = boxOf(el);
    // Distance from the box, zero inside it: the nearest area within the margin wins.
    const d = Math.hypot(
      Math.max(b.left - x, 0, x - b.left - b.width),
      Math.max(b.top - y, 0, y - b.top - b.height),
    );
    if (d <= HIT_MARGIN && (best === null || d < best.d)) best = { el, d };
  }
  if (best === null) return null;
  const box = boxOf(best.el);
  const panels = (best.el.getAttribute('data-pnx-area') ?? '').split(' ') as PanelId[];
  const target = panels.find((p) => p !== panel && p !== 'tools') ?? null;
  if (target === null) return null;
  const zone = heldZone(
    Math.min(Math.max(x, box.left), box.left + box.width),
    Math.min(Math.max(y, box.top), box.top + box.height),
    box,
    prev,
    target,
  );
  return { drop: { target, zone }, box: previewBox(box, zone, false) };
}

/** The translucent rectangle of where a panel lands and the label that follows the pointer. */
function overlays(doc: Document): { shade: HTMLElement; ghost: HTMLElement } {
  const shade = h(doc, 'div', { class: 'pnx-dropzone', hidden: true });
  const ghost = h(doc, 'div', { class: 'pnx-drag-ghost', hidden: true });
  doc.body.append(shade, ghost);
  return { shade, ghost };
}

/** Put the rectangle over the box where the panel would land. */
function placeShade(shade: HTMLElement, box: Box | null, zone: Zone | 'tab'): void {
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

/** The page while a drag runs: the panel being moved stays in place, faded, and its name follows the pointer. */
function startDrag(ctx: Ctx, panel: PanelId, ghost: HTMLElement): void {
  const { layout, t } = ctx;
  layout.root.setAttribute('data-pnx-dragging', panel);
  layout.panels[panel].closest('.pnx-dframe, [data-pnx-area]')?.classList.add('is-source');
  ghost.textContent = t(`dock.panel.${panel}`);
  ghost.hidden = false;
}

/** The label stays inside the window, on the left of the pointer near the right edge. */
function placeGhost(env: Ctx['env'], ghost: HTMLElement, e: PointerEvent): void {
  const room = env.win.innerWidth - ghost.offsetWidth - 8;
  const x = e.clientX + 12 > room ? e.clientX - ghost.offsetWidth - 12 : e.clientX + 12;
  ghost.style.transform = `translate(${x}px, ${e.clientY + 12}px)`;
}

/**
 * Drag and drop of panels with pointer events, so mouse, pen and touch work alike. A grip (any
 * `[data-panel]` inside `.pnx-grip` or a draggable tab) starts it; translucent rectangles show where
 * the panel lands; release docks it, Escape cancels. A double click on a grip maximises the panel.
 */
export function bindDockDrag(
  ctx: Ctx,
  on: {
    move(panel: PanelId, target: PanelId | null, zone: Zone, index?: number): boolean;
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
    layout.root.querySelectorAll('.is-source').forEach((el) => el.classList.remove('is-source'));
    if (!dragging) return;
    if (!commit) return void toast.show(t('toast.dragCancelled'));
    if (drop === null || !on.move(panel, drop.target, drop.zone, drop.index))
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
      startDrag(ctx, drag.panel, ghost);
    }
    e.preventDefault();
    placeGhost(env, ghost, e);
    const hit = dropAt(ctx, drag.panel, e.clientX, e.clientY, drag.drop);
    drag.drop = hit?.drop ?? null;
    placeShade(
      shade,
      hit?.box ?? null,
      hit?.drop.index === undefined ? (hit?.drop.zone ?? 'center') : 'tab',
    );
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
