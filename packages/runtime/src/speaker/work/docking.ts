// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { all, el, icon } from '../kit/dom';
import { type Drop, type Panel, dropPanel } from '../logic/tree';
import type { Ui } from '../ui';
import type { Work } from './layout';
import type { LayoutModel } from './model';
import { panelName } from './panels';

type Zone =
  | { z: 'page-left' | 'page-right' | 'page-top' | 'page-bottom' }
  | { z: 'tabs'; tb: HTMLElement; ts: HTMLElement[]; idx: number }
  | { z: 'left' | 'right' | 'top' | 'bottom' | 'center'; a: HTMLElement; r: DOMRect };

const PAGE_EDGE = 16;
const START = 6;
const PAGE_BOX = {
  left: [0, 0, 0.3, 1],
  right: [0.7, 0, 0.3, 1],
  top: [0, 0, 1, 0.3],
  bottom: [0, 0.7, 1, 0.3],
} as const;
const AREA_BOX = {
  left: [0, 0, 0.5, 1],
  right: [0.5, 0, 0.5, 1],
  top: [0, 0, 1, 0.5],
  bottom: [0, 0.5, 1, 0.5],
  center: [0, 0, 1, 1],
} as const;

function zoneAt(doc: Document, work: HTMLElement, x: number, y: number, id: string): Zone | null {
  const w = work.getBoundingClientRect();
  if (x - w.left < PAGE_EDGE) return { z: 'page-left' };
  if (w.right - x < PAGE_EDGE) return { z: 'page-right' };
  if (y - w.top < PAGE_EDGE) return { z: 'page-top' };
  if (w.bottom - y < PAGE_EDGE) return { z: 'page-bottom' };
  const els = doc.elementsFromPoint(x, y);
  const tb = els.map((e) => e.closest<HTMLElement>('.pnx-ui-atabs')).find(Boolean);
  if (tb) {
    const ts = all(tb, '.t').filter((b) => b.dataset.grip !== id);
    let idx = ts.length;
    for (let i = 0; i < ts.length; i++) {
      const r = ts[i]!.getBoundingClientRect();
      if (x < r.left + r.width / 2) {
        idx = i;
        break;
      }
    }
    if (ts.length) return { z: 'tabs', tb, ts, idx };
  }
  const a = els.map((e) => e.closest<HTMLElement>('.pnx-ui-area')).find(Boolean);
  if (!a) return null;
  const r = a.getBoundingClientRect();
  const fx = (x - r.left) / r.width;
  const fy = (y - r.top) / r.height;
  const m = Math.min(fx, 1 - fx, fy, 1 - fy);
  const z =
    m > 0.3 ? 'center' : m === fx ? 'left' : m === 1 - fx ? 'right' : m === fy ? 'top' : 'bottom';
  return { z, a, r };
}

function toDrop(z: Zone, id: Panel): Drop | null {
  if (z.z === 'tabs') {
    const order = z.ts.map((b) => b.dataset.grip as Panel);
    return { z: 'tabs', anchor: order[0]!, order, idx: z.idx };
  }
  if (z.z.startsWith('page-')) return { z: z.z } as Drop;
  const area = (z as { a: HTMLElement }).a;
  const anchor = all(area, '.pnx-ui-panel')
    .map((p) => p.dataset.p as Panel)
    .find((x) => x !== id);
  return anchor ? { z: z.z, anchor } : null;
}

/** Drag a panel by its grip, head or tab: onto any edge of an area, its middle, a tab row or a page edge. */
// eslint-disable-next-line max-lines-per-function -- one closure shares the drag state across the pointer handlers
export function bindDocking(ui: Ui, model: LayoutModel, work: Work): () => void {
  const { doc, kit, t } = ui;
  const win = kit.env.win;
  let st: {
    id: Panel;
    x: number;
    y: number;
    on: boolean;
    ghost?: HTMLElement;
    dz?: HTMLElement;
    zone?: Zone | null;
  } | null = null;
  const down = (e: PointerEvent): void => {
    if (e.button || work.isFlat()) return;
    const target = e.target as Element;
    let id = target.closest<HTMLElement>('[data-grip]')?.dataset.grip;
    if (!id) {
      if (target.closest('button,input,a,textarea,.pnx-ui-fsz,.pnx-ui-slide-b')) return;
      id = target.closest('.pnx-ui-panel:not(.cur)>.ph')?.closest<HTMLElement>('.pnx-ui-panel')
        ?.dataset.p;
    }
    if (!id) return;
    st = { id: id as Panel, x: e.clientX, y: e.clientY, on: false };
  };
  const place = (box: { l: number; t: number; w: number; h: number }, dz: HTMLElement): void => {
    const a = kit.app.getBoundingClientRect();
    Object.assign(dz.style, {
      opacity: '1',
      left: `${box.l - a.left}px`,
      top: `${box.t - a.top}px`,
      width: `${box.w}px`,
      height: `${box.h}px`,
    });
  };
  const move = (e: PointerEvent): void => {
    if (!st) return;
    if (!st.on) {
      if (Math.hypot(e.clientX - st.x, e.clientY - st.y) < START) return;
      st.on = true;
      ui.tips.hide();
      doc.body.classList.add('pnx-ui-grabbing');
      st.ghost = el(
        doc,
        'div',
        { class: 'pnx-ui-dghost' },
        el(doc, 'span', {}, icon(doc, 'grip')),
        panelName(ui, st.id),
      );
      st.dz = el(doc, 'div', { class: 'pnx-ui-dz' });
      kit.layer.append(st.ghost, st.dz);
    }
    const { ghost, dz } = st;
    if (!ghost || !dz) return;
    const a = kit.app.getBoundingClientRect();
    ghost.style.left = `${e.clientX - a.left + 12}px`;
    ghost.style.top = `${e.clientY - a.top + 12}px`;
    const z = (st.zone = zoneAt(doc, work.el, e.clientX, e.clientY, st.id));
    if (!z) {
      dz.style.opacity = '0';
      return;
    }
    dz.dataset.z = z.z;
    if (z.z === 'tabs') {
      const before = z.idx < z.ts.length;
      const ref = (before ? z.ts[z.idx] : z.ts.at(-1))!.getBoundingClientRect();
      const tr = z.tb.getBoundingClientRect();
      dz.textContent = '';
      place(
        { l: before ? ref.left - 3 : ref.right + 1, t: tr.top + 3, w: 3, h: tr.height - 6 },
        dz,
      );
      return;
    }
    const isPage = z.z.startsWith('page-');
    const r = isPage ? work.el.getBoundingClientRect() : (z as { r: DOMRect }).r;
    const q = isPage
      ? PAGE_BOX[z.z.slice(5) as keyof typeof PAGE_BOX]
      : AREA_BOX[z.z as keyof typeof AREA_BOX];
    dz.textContent = isPage ? t('ui.dock.pageEdge') : z.z === 'center' ? t('ui.dock.stack') : '';
    place(
      {
        l: r.left + q[0] * r.width,
        t: r.top + q[1] * r.height,
        w: r.width * q[2],
        h: r.height * q[3],
      },
      dz,
    );
  };
  const low = (id: Panel): string => t(`ui.panel.inline.${id}`);
  const message = (id: Panel, d: Drop): string => {
    const name = panelName(ui, id);
    if (d.z.startsWith('page-'))
      return t('ui.dock.movedPage', { name: low(id), side: t(`ui.side.${d.z.slice(5)}`) });
    if (d.z === 'tabs') return t('ui.dock.placedTabs', { name });
    if (d.z === 'center') return t('ui.dock.stacked', { name });
    const anchor = low((d as { anchor: Panel }).anchor);
    return t('ui.dock.movedBeside', { name: low(id), side: t(`ui.side.${d.z}`), anchor });
  };
  const up = (): void => {
    if (!st) return;
    const s = st;
    st = null;
    doc.body.classList.remove('pnx-ui-grabbing');
    if (!s.on) return;
    s.ghost?.remove();
    s.dz?.remove();
    const sup = (ev: Event): void => {
      ev.stopPropagation();
      ev.preventDefault();
    };
    win.addEventListener('click', sup, { capture: true, once: true });
    kit.clock.after(60, () => win.removeEventListener('click', sup, true));
    const d = s.zone ? toDrop(s.zone, s.id) : null;
    if (!d) return;
    const next = dropPanel(model.base(), s.id, d);
    if (!next) return;
    if (d.z === 'tabs') {
      const order = d.order.filter((x) => x !== s.id);
      order.splice(d.idx, 0, s.id);
      ui.prefs.set('areaTab', { ...ui.prefs.get('areaTab'), [order.join('+')]: s.id });
    }
    model.commit(next, 'custom', message(s.id, d));
  };
  const key = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape' || !st?.on) return;
    st.ghost?.remove();
    st.dz?.remove();
    st = null;
    doc.body.classList.remove('pnx-ui-grabbing');
    e.stopPropagation();
  };
  work.el.addEventListener('pointerdown', down);
  win.addEventListener('pointermove', move);
  win.addEventListener('pointerup', up);
  win.addEventListener('keydown', key, true);
  return () => {
    work.el.removeEventListener('pointerdown', down);
    win.removeEventListener('pointermove', move);
    win.removeEventListener('pointerup', up);
    win.removeEventListener('keydown', key, true);
  };
}
