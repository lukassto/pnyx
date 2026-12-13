// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ENV_SPEAKER_PREFS_BUDGET_MIN_SEC } from '../../config/generated';
import { svg } from '../../dom/h';
import { btn, clamp, el, icon } from '../kit/dom';
import { type ClockInput, mmss, slideStateOf } from '../logic/clock';
import type { Ui } from '../ui';

const RING = 75.4;

/** The budget chip: a ring that fills as the slide's time is used, and the time left. */
export function buildBudget(ui: Ui): HTMLElement {
  const { doc, t } = ui;
  const ring = svg(doc, 'svg', { viewBox: '0 0 30 30' });
  ring.append(
    svg(doc, 'circle', { class: 'bgc', cx: 15, cy: 15, r: 12 }),
    svg(doc, 'circle', { class: 'fg', cx: 15, cy: 15, r: 12 }),
  );
  return el(
    doc,
    'button',
    {
      type: 'button',
      class: 'pnx-ui-budget hide-narrow',
      'data-tip': t('ui.budget.tip'),
      'data-sub': t('ui.budget.tipSub'),
      onclick: (e: MouseEvent) => {
        budgetPopover(ui, e.currentTarget as Element);
      },
    },
    el(doc, 'span', { class: 'pnx-ui-ring' }, ring),
    el(doc, 'span', {}, el(doc, 'b'), el(doc, 'small')),
  );
}

/** Repaint the ring and the time left. */
export function paintBudget(ui: Ui, root: HTMLElement, c: ClockInput): void {
  const ss = slideStateOf(c);
  const ring = root.querySelector<HTMLElement>('.pnx-ui-ring');
  if (ring) ring.dataset.p = ss.p;
  const fg = root.querySelector<SVGElement>('.fg');
  if (fg) fg.style.strokeDashoffset = String(RING * (1 - Math.min(ss.f, 1)));
  const b = root.querySelector('b');
  if (b) b.textContent = `${ss.left < 0 ? '+' : ''}${mmss(ss.left)}`;
  const small = root.querySelector('small');
  if (small) small.textContent = ui.t(ss.left < 0 ? 'ui.budget.over' : 'ui.budget.left');
}

/** Change the time of the current slide: steps, back to automatic, and the timer settings. */
export function budgetPopover(ui: Ui, anchor: Element): void {
  const { doc, t, talk, prefs } = ui;
  const i = talk.idx();
  const val = el(doc, 'b', { class: 'val' });
  const src = el(doc, 'span', { class: 'pnx-ui-hint' });
  const upd = (): void => {
    const b = talk.budget();
    val.textContent = mmss(b.sec[i] ?? 0);
    const s = b.src[i] ?? 'auto';
    const auto =
      prefs.get('budgetMode') === 'fixed' ? 'ui.budget.src.fixed' : 'ui.budget.src.spread';
    src.textContent = t(s === 'auto' ? auto : `ui.budget.src.${s}`);
  };
  const step = (d: number): void => {
    const cur = talk.budget().sec[i] ?? 0;
    ui.set('overrides', {
      ...prefs.get('overrides'),
      [i]: Math.max(ENV_SPEAKER_PREFS_BUDGET_MIN_SEC, cur + d),
    });
    upd();
  };
  const auto = (): void => {
    ui.set(
      'overrides',
      Object.fromEntries(Object.entries(prefs.get('overrides')).filter(([k]) => k !== String(i))),
    );
    upd();
  };
  const title = ui.data.slides[i]?.title ?? '';
  const box = el(
    doc,
    'div',
    { class: 'pnx-ui-budpop' },
    el(doc, 'div', { class: 'pnx-ui-hint hd' }, t('ui.budget.slide', { n: i + 1, title })),
    el(
      doc,
      'div',
      { class: 'row' },
      btn(doc, '', t('ui.budget.minus15'), () => step(-15)),
      val,
      btn(doc, '', t('ui.budget.plus15'), () => step(15)),
      btn(doc, 'pri end', t('ui.budget.plus60'), () => step(60)),
    ),
    el(
      doc,
      'div',
      { class: 'row src' },
      src,
      btn(doc, 'ghost sm end', [icon(doc, 'reset'), t('ui.budget.auto')], auto),
    ),
    el(
      doc,
      'div',
      { class: 'row more' },
      btn(doc, 'ghost sm', t('ui.budget.settings'), () => {
        ui.pops.closeAll();
        ui.act.openSettings('timer');
      }),
    ),
  );
  upd();
  const stop = prefs.subscribe((id) => {
    if (id === 'overrides') upd();
  });
  ui.pops.open(anchor, box, { align: 'end', onClose: () => void stop() });
}

/** The strip under the bar: one segment per slide, filled by the time spent on it. */
export function paintProgress(ui: Ui, pr: HTMLElement, c: ClockInput): void {
  const { doc } = ui;
  pr.style.display = ui.prefs.get('budgetRing') ? '' : 'none';
  const n = c.budget.sec.length;
  if (pr.children.length !== n + 1) {
    pr.replaceChildren(...c.budget.sec.map(() => el(doc, 'i', {}, el(doc, 'b'))), el(doc, 'em'));
  }
  const segs = [...pr.querySelectorAll<HTMLElement>('i')];
  segs.forEach((s, i) => {
    const bud = c.budget.sec[i] ?? 1;
    s.style.flex = String(bud);
    const sp = i < c.idx ? (c.spent[i] ?? 0) : i === c.idx ? c.slideT : 0;
    const fill = s.firstElementChild as HTMLElement;
    fill.style.width = `${Math.min(sp / bud, 1) * 100}%`;
    s.toggleAttribute('data-over', sp > bud);
    s.toggleAttribute('data-cur', i === c.idx);
  });
  const em = pr.querySelector('em');
  const total = c.budget.total || 1;
  if (em) em.style.left = `calc(12px + (100% - 24px) * ${clamp(c.elapsed / total, 0, 1)})`;
}
