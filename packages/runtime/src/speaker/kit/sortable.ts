// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { all, el } from './dom';
import type { Kit } from './host';
import { type SortAxis, type SortTarget, lineBox, pickTarget } from './sortable-pick';

/** A finished drag: the item, where it came from and where it goes. */
export interface SortDrop {
  readonly item: HTMLElement;
  readonly from: { readonly zone: HTMLElement; readonly index: number };
  readonly to: { readonly zone: HTMLElement; readonly index: number };
}

/** Options of one sortable list or set of zones. */
export interface SortOptions {
  readonly item: string;
  readonly zone?: string;
  readonly handle?: string;
  readonly skip?: string;
  readonly axis?: SortAxis;
  readonly pad?: number;
  readonly nearest?: boolean;
  readonly zoneHl?: boolean;
  readonly enabled?: () => boolean;
  readonly onStart?: () => void;
  readonly onDrop: (d: SortDrop) => void;
}

interface DragState {
  on: boolean;
  cancel: boolean;
  w: number;
  h: number;
  ghost: HTMLElement | null;
  line: HTMLElement | null;
  t: SortTarget | null;
}

const THRESHOLD = 5;
const CLICK_GUARD_MS = 60;

/** One pointer based reorder for every list: a ghost follows the pointer, a line shows the slot. */
// eslint-disable-next-line max-lines-per-function -- one drag closure shares its state across the pointer and key handlers.
export function sortable(kit: Kit, root: HTMLElement, o: SortOptions): () => void {
  const { doc, app, layer, env } = kit;
  const win = env.win;
  const axis = o.axis ?? 'x';
  const zones = (): HTMLElement[] => (o.zone ? all(root, o.zone) : [root]);
  // eslint-disable-next-line max-lines-per-function -- the drag state lives in this closure.
  const start = (e: PointerEvent): void => {
    if (e.button || (o.enabled && !o.enabled())) return;
    const target = e.target as Element;
    const it = target.closest<HTMLElement>(o.item);
    if (!it || !root.contains(it)) return;
    if (o.handle && !target.closest(o.handle)) return;
    if (o.skip && target.closest(o.skip)) return;
    const zone0 = it.parentElement!;
    const from = [...zone0.children].filter((c) => c.matches(o.item)).indexOf(it);
    const st: DragState = {
      on: false,
      cancel: false,
      w: 0,
      h: 0,
      ghost: null,
      line: null,
      t: null,
    };
    const x0 = e.clientX;
    const y0 = e.clientY;
    const clean = (): void => {
      win.removeEventListener('pointermove', move);
      win.removeEventListener('pointerup', up);
      win.removeEventListener('keydown', key, true);
      st.ghost?.remove();
      st.line?.remove();
      it.classList.remove('pnx-ui-dragging');
      doc.body.classList.remove('pnx-ui-grabbing');
      zones().forEach((z) => z.classList.remove('pnx-ui-dropover'));
    };
    const key = (ev: KeyboardEvent): void => {
      if (ev.key !== 'Escape') return;
      ev.stopPropagation();
      st.cancel = true;
      clean();
    };
    const begin = (): void => {
      st.on = true;
      o.onStart?.();
      doc.body.classList.add('pnx-ui-grabbing');
      it.classList.add('pnx-ui-dragging');
      const r = kit.rel(it);
      st.w = r.w;
      st.h = r.h;
      const ghost = it.cloneNode(true) as HTMLElement;
      ghost.classList.add('pnx-ui-dghost2');
      ghost.classList.remove('pnx-ui-dragging');
      ghost.style.width = `${r.w}px`;
      ghost.style.height = `${r.h}px`;
      st.ghost = ghost;
      st.line = el(doc, 'div', { class: 'pnx-ui-dline' });
      layer.append(ghost, st.line);
    };
    const move = (ev: PointerEvent): void => {
      if (!st.on) {
        if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < THRESHOLD) return;
        begin();
      }
      const a = app.getBoundingClientRect();
      const { ghost, line } = st;
      if (!ghost || !line) return;
      ghost.style.left = `${ev.clientX - a.left - st.w / 2}px`;
      ghost.style.top = `${ev.clientY - a.top - st.h / 2}px`;
      const zs = zones();
      zs.forEach((z) => z.classList.remove('pnx-ui-dropover'));
      const at = { x: ev.clientX, y: ev.clientY, pad: o.pad ?? 8, nearest: !!o.nearest, axis };
      const t = (st.t = pickTarget(zs, it, o.item, at));
      line.style.opacity = t ? '1' : '0';
      if (!t) return;
      if (zs.length > 1 || o.zoneHl) t.z.classList.add('pnx-ui-dropover');
      const b = lineBox(t, kit.rel(t.z), kit.rel, axis);
      Object.assign(line.style, {
        left: `${b.x}px`,
        top: `${b.y}px`,
        width: `${b.w}px`,
        height: `${b.h}px`,
      });
    };
    const up = (): void => {
      const { on, t, cancel } = st;
      clean();
      if (!on || cancel) return;
      const sup = (ev: Event): void => {
        ev.stopPropagation();
        ev.preventDefault();
      };
      win.addEventListener('click', sup, { capture: true, once: true });
      kit.clock.after(CLICK_GUARD_MS, () => {
        win.removeEventListener('click', sup, true);
      });
      if (t)
        o.onDrop({ item: it, from: { zone: zone0, index: from }, to: { zone: t.z, index: t.idx } });
    };
    win.addEventListener('pointermove', move);
    win.addEventListener('pointerup', up);
    win.addEventListener('keydown', key, true);
  };
  root.addEventListener('pointerdown', start);
  return () => {
    root.removeEventListener('pointerdown', start);
  };
}
