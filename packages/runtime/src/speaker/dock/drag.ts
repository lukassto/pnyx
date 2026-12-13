// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { el } from '../kit/dom';
import type { Ui } from '../ui';

type Edge = 'top' | 'bottom' | 'left' | 'right';
const EDGES: readonly Edge[] = ['top', 'bottom', 'left', 'right'];

/** The edge of a box nearest to a point inside it. */
function nearestEdge(x: number, y: number, w: number, h: number): Edge {
  const d: Record<Edge, number> = { left: x, right: w - x, top: y, bottom: h - y };
  return EDGES.reduce<Edge>((m, k) => (d[k] < d[m] ? k : m), 'bottom');
}

/** Drag the toolbar by its grip and snap it to the nearest edge of the slide panel. */
export function bindDockDrag(ui: Ui, dockEl: HTMLElement, rebuild: () => void): () => void {
  const { doc, kit, prefs, t } = ui;
  const win = kit.env.win;
  let st: { pc: HTMLElement; dx: number; dy: number; edge: Edge } | null = null;
  const down = (e: PointerEvent): void => {
    const g = (e.target as Element).closest('[data-dockgrip]');
    const pc = dockEl.parentElement;
    if (!g || !pc || !dockEl.contains(g) || e.button) return;
    e.preventDefault();
    ui.tips.hide();
    const r = dockEl.getBoundingClientRect();
    const p = pc.getBoundingClientRect();
    st = { pc, dx: e.clientX - r.left, dy: e.clientY - r.top, edge: prefs.get('dock') };
    dockEl.classList.add('dragging');
    Object.assign(dockEl.style, {
      transform: 'none',
      right: 'auto',
      bottom: 'auto',
      left: `${r.left - p.left}px`,
      top: `${r.top - p.top}px`,
    });
    for (const k of EDGES) pc.append(el(doc, 'div', { class: 'pnx-ui-edge', 'data-e': k }));
  };
  const move = (e: PointerEvent): void => {
    if (!st) return;
    const p = st.pc.getBoundingClientRect();
    dockEl.style.left = `${e.clientX - p.left - st.dx}px`;
    dockEl.style.top = `${e.clientY - p.top - st.dy}px`;
    st.edge = nearestEdge(e.clientX - p.left, e.clientY - p.top, p.width, p.height);
    for (const x of Array.from(st.pc.querySelectorAll<HTMLElement>('.pnx-ui-edge')))
      x.toggleAttribute('data-on', x.dataset.e === st.edge);
  };
  const up = (): void => {
    if (!st) return;
    const s = st;
    st = null;
    for (const x of Array.from(s.pc.querySelectorAll('.pnx-ui-edge'))) x.remove();
    dockEl.classList.remove('dragging');
    for (const k of ['left', 'top', 'right', 'bottom', 'transform'] as const) dockEl.style[k] = '';
    ui.set('dock', s.edge, t('ui.tools.moved', { side: t(`ui.side.${s.edge}`) }));
    rebuild();
  };
  doc.addEventListener('pointerdown', down);
  win.addEventListener('pointermove', move);
  win.addEventListener('pointerup', up);
  return () => {
    doc.removeEventListener('pointerdown', down);
    win.removeEventListener('pointermove', move);
    win.removeEventListener('pointerup', up);
  };
}
