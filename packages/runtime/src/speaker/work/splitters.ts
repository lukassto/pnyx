// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { all, clamp } from '../kit/dom';
import { evenOut, withRatios } from '../logic/tree';
import type { Ui } from '../ui';
import type { Work } from './layout';
import type { LayoutModel } from './model';

const SNAP_PX = 70;

/** Collapse an area to a rail at the side, with Undo. */
export function railArea(ui: Ui, model: LayoutModel, work: Work, area: HTMLElement | null): void {
  const { t, prefs } = ui;
  const key = area?.dataset.key;
  if (!area || !key || !area.closest('.pnx-ui-part')) {
    ui.toast(t('ui.rail.only'));
    return;
  }
  if (prefs.get('rail').includes(key)) return;
  prefs.set('rail', [...prefs.get('rail'), key]);
  model.changed();
  ui.toast(t('ui.rail.collapsed', { name: work.railName(key) }), {
    undo: () => {
      prefs.set(
        'rail',
        prefs.get('rail').filter((x) => x !== key),
      );
      model.changed();
    },
  });
}

/** Splitters stop at the minimum and snap an area to a rail when pushed well past it; rails restore on click. */
// eslint-disable-next-line max-lines-per-function -- one closure shares the drag state across the pointer handlers
export function bindSplitters(ui: Ui, model: LayoutModel, work: Work): () => void {
  const { kit, prefs, t, doc } = ui;
  const win = kit.env.win;
  const scale = (): number =>
    parseFloat(win.getComputedStyle(kit.app).getPropertyValue('--pnx-ui-scale')) || 1;
  const click = (e: Event): void => {
    const r = (e.target as Element).closest<HTMLElement>('.pnx-ui-rail');
    if (!r) return;
    const key = r.dataset.key ?? '';
    if (prefs.get('rail').includes(key)) {
      prefs.set(
        'rail',
        prefs.get('rail').filter((x) => x !== key),
      );
      model.changed();
      ui.toast(t('ui.rail.restored', { name: work.railName(key) }));
    } else ui.toast(t('ui.rail.noRoomToast', { name: work.railName(key) }));
  };
  const down = (e: PointerEvent): void => {
    const g = (e.target as Element).closest<HTMLElement>('.pnx-ui-gutter');
    if (!g || e.button) return;
    e.preventDefault();
    ui.tips.hide();
    const sp = g.parentElement!;
    const row = sp.dataset.dir === 'row';
    const i = Number(g.dataset.i);
    const parts = all(sp, ':scope>.pnx-ui-part');
    const A = parts[i];
    const B = parts[i + 1];
    if (!A || !B || A.classList.contains('railed') || B.classList.contains('railed')) return;
    g.classList.add('drag');
    doc.body.classList.add('pnx-ui-grabbing');
    const size = (x: HTMLElement): number => (row ? x.offsetWidth : x.offsetHeight);
    const ra = parseFloat(A.style.flexGrow);
    const rb = parseFloat(B.style.flexGrow);
    const pa = size(A);
    const pb = size(B);
    const tot = ra + rb;
    const x0 = row ? e.clientX : e.clientY;
    const minA = Number(A.dataset.min);
    const minB = Number(B.dataset.min);
    const snapPx = SNAP_PX * scale();
    let snap: HTMLElement | null = null;
    let moved = false;
    A.dataset.snap = ui.t('ui.gutter.snap');
    B.dataset.snap = A.dataset.snap;
    const railable = (p: HTMLElement): boolean => {
      const first = p.firstElementChild as HTMLElement | null;
      return !!first?.classList.contains('pnx-ui-area') && !first.dataset.min;
    };
    const move = (ev: PointerEvent): void => {
      const want = pa + (row ? ev.clientX : ev.clientY) - x0;
      moved ||= want !== pa;
      const hi = pa + pb - minB;
      const na = clamp(want, minA, hi);
      snap = want < minA - snapPx && railable(A) ? A : want > hi + snapPx && railable(B) ? B : null;
      A.classList.toggle('snapping', snap === A);
      B.classList.toggle('snapping', snap === B);
      A.style.flex = `${(tot * na) / (pa + pb)} 1 0`;
      B.style.flex = `${tot * (1 - na / (pa + pb))} 1 0`;
    };
    const up = (): void => {
      win.removeEventListener('pointermove', move);
      win.removeEventListener('pointerup', up);
      g.classList.remove('drag');
      doc.body.classList.remove('pnx-ui-grabbing');
      A.classList.remove('snapping');
      B.classList.remove('snapping');
      // A press without a move redraws nothing, so a double click still finds its gutter.
      if (!moved) return;
      const grows = parts.map((p) => parseFloat(p.style.flexGrow) || 0);
      const sum = grows.reduce((a, b) => a + b, 0) || 1;
      prefs.set(
        'tree',
        withRatios(
          model.base(),
          sp.dataset.path ?? '',
          grows.map((x) => (x * 100) / sum),
        ),
      );
      if (snap) railArea(ui, model, work, snap.firstElementChild as HTMLElement);
      else model.changed();
    };
    win.addEventListener('pointermove', move);
    win.addEventListener('pointerup', up);
  };
  const dbl = (e: MouseEvent): void => {
    const g = (e.target as Element).closest<HTMLElement>('.pnx-ui-gutter');
    if (!g) return;
    const path = g.parentElement?.dataset.path ?? '';
    model.commit(evenOut(model.base(), path, Number(g.dataset.i)), 'custom', t('ui.gutter.evened'));
  };
  work.el.addEventListener('click', click);
  work.el.addEventListener('pointerdown', down);
  work.el.addEventListener('dblclick', dbl);
  return () => {
    work.el.removeEventListener('click', click);
    work.el.removeEventListener('pointerdown', down);
    work.el.removeEventListener('dblclick', dbl);
  };
}
