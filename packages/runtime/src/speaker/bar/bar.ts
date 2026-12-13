// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { all, el, mark } from '../kit/dom';
import { sortable } from '../kit/sortable';
import { type ClockInput, mmss, paceOf } from '../logic/clock';
import { type BarZones, DEFAULT_PREFS } from '../logic/prefs';
import type { Ui } from '../ui';
import { installKeyStart } from './keystart';
import { paintBudget, paintProgress } from './budget';
import { type BarItem, type BarPorts, barItems, layoutIcon, paintLayChip } from './items';
import { clockFormat, paintTimer } from './timer';
import { paintTab } from './tab';

/** The top bar. */
export interface Bar {
  readonly el: HTMLElement;
  readonly render: () => void;
  /** Repaint the moving parts: timer, pace, budget, counter, strip, tab. */
  readonly paint: () => void;
  readonly fit: () => void;
  readonly resetBar: () => void;
  readonly items: () => Readonly<Record<string, BarItem>>;
  readonly stop: () => void;
}

const ZONES = ['start', 'center', 'end'] as const;

/** Hide items by priority until the bar fits: dot only, pace, budget, eye, title, short chip, palette, captions. */
function fitBar(bar: HTMLElement, statusLabel: string, arranging: boolean): void {
  for (const x of all(bar, '[data-ovf]')) x.removeAttribute('data-ovf');
  bar.removeAttribute('data-dot');
  bar.removeAttribute('data-step');
  bar.removeAttribute('data-cap');
  if (statusLabel === 'dot') bar.dataset.dot = '1';
  if (arranging) return;
  const over = (): boolean =>
    all(bar, ':scope>.pnx-ui-zone').some((z) => z.scrollWidth > z.clientWidth + 1) ||
    bar.scrollWidth > bar.clientWidth + 1;
  const hide = (id: string) => (): void => {
    for (const x of all(bar, `[data-bid=${id}]`)) x.setAttribute('data-ovf', '');
  };
  const steps = [
    (): void => {
      if (statusLabel !== 'always') bar.dataset.dot = '1';
    },
    hide('pace'),
    hide('budget'),
    hide('next'),
    hide('title'),
    (): void => {
      bar.dataset.step = '6';
    },
    hide('palette'),
    (): void => {
      bar.dataset.cap = '1';
    },
  ];
  for (const s of steps) {
    if (!over()) break;
    s();
  }
}

/** The pace chip: on track, ahead, behind or over, with its tooltip. */
function paintPace(ui: Ui, pc: HTMLElement, c: ClockInput): void {
  const { t } = ui;
  const pi = paceOf(c);
  const idle = c.run === 'ready' && c.paceOn ? t('ui.pace.none') : '';
  const txt =
    pi.p === 'none'
      ? idle
      : t(`ui.pace.${pi.p}`, { t: mmss(pi.p === 'over' ? c.elapsed - c.budget.total : pi.d) });
  if (pc.textContent !== txt) pc.textContent = txt;
  pc.dataset.p = pi.p;
  const late = pi.p === 'behind' || pi.p === 'over';
  pc.dataset.tip =
    pi.p === 'ahead'
      ? t('ui.pace.tipAhead', { t: mmss(pi.d) })
      : late
        ? t('ui.pace.tipBehind', { t: mmss(pi.d) })
        : t('ui.pace.tipPlan');
  pc.dataset.sub = t('ui.pace.tipSub');
}

/** Build the bar. `ports` gives the status and the layout name; `onArrange` rebuilds the toolbar. */
// eslint-disable-next-line max-lines-per-function -- one closure shares the bar, its items and the fit across the handlers
export function createBar(ui: Ui, ports: BarPorts): Bar {
  const { doc, t, prefs, kit, talk } = ui;
  const bar = el(doc, 'header', { class: 'pnx-ui-bar' });
  let items = barItems(ui, ports);
  let clock = clockFormat(ui);
  const arranging = (): boolean => kit.app.classList.contains('arranging');
  const fit = (): void => {
    fitBar(bar, prefs.get('statusLabel'), arranging());
  };
  let prevRun = talk.run();
  let prevIdx = talk.idx();
  const paint = (): void => {
    const c: ClockInput = talk.clock();
    if (
      prevRun === 'ready' &&
      c.run === 'run' &&
      c.idx !== prevIdx &&
      prefs.get('timerStart') === 'advance'
    )
      ui.toast(t('ui.timer.startedAdvance'));
    prevRun = c.run;
    prevIdx = c.idx;
    const tm = bar.querySelector<HTMLElement>('.pnx-ui-timer');
    if (tm) paintTimer(ui, tm, c, clock);
    const pc = bar.querySelector<HTMLElement>('.pnx-ui-pace');
    if (pc) paintPace(ui, pc, c);
    const bd = bar.querySelector<HTMLElement>('.pnx-ui-budget');
    if (bd) paintBudget(ui, bd, c);
    const cn = bar.querySelector('.pnx-ui-counter');
    const ct = `${talk.idx() + 1} / ${talk.total}`;
    if (cn && cn.textContent !== ct) cn.textContent = ct;
    const pr = bar.querySelector<HTMLElement>('.pnx-ui-bprog');
    if (pr) paintProgress(ui, pr, c);
    const chip = bar.querySelector<HTMLElement>('.pnx-ui-laychip');
    if (chip) paintLayChip(ui, chip, ports.layoutName(), ports.layoutDirty());
    const nb = bar.querySelector('[data-nextbtn]');
    nb?.setAttribute('aria-pressed', String(prefs.get('nextMode') !== 'off'));
    paintTab(ui, c, ports.status.state());
  };
  const zone = (z: (typeof ZONES)[number]): HTMLElement => {
    const d = el(doc, 'div', { class: `pnx-ui-zone ${z}`, 'data-z': z });
    if (z === 'start')
      d.append(
        el(
          doc,
          'div',
          {
            class: 'pnx-ui-brand',
            'data-tip': t('ui.bar.brand'),
            'data-sub': t('ui.bar.presenter'),
          },
          mark(doc),
        ),
      );
    for (const id of prefs.get('bar')[z]) {
      const item = items[id];
      if (!item) continue;
      const node = item.build();
      node.dataset.bid = id;
      d.append(node);
      if (id === 'next') d.append(layoutIcon(ui));
    }
    if (z === 'end' && !d.querySelector('.layicon')) d.prepend(layoutIcon(ui));
    return d;
  };
  const render = (): void => {
    items = barItems(ui, ports);
    clock = clockFormat(ui);
    bar.replaceChildren(...ZONES.map(zone), el(doc, 'div', { class: 'pnx-ui-bprog' }));
    paint();
    fit();
  };
  const resetBar = (): void => {
    ui.set('bar', DEFAULT_PREFS.bar, t('ui.bar.reset'));
  };
  bar.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const at = el(doc, 'span', { class: 'pnx-ui-anchor' });
    at.style.cssText = `position:absolute;left:${e.clientX - kit.app.getBoundingClientRect().left}px;top:${e.clientY - kit.app.getBoundingClientRect().top}px;width:1px;height:1px`;
    kit.layer.append(at);
    ui.pops.menu(
      at,
      [
        { text: t('ui.bar.arrange'), icon: 'grip', run: () => ui.act.arrange(true) },
        { text: t('ui.bar.customise'), icon: 'bar', run: () => ui.act.openSettings('bar') },
        { text: t('ui.bar.resetMenu'), icon: 'reset', run: resetBar },
      ],
      { onClose: () => at.remove() },
    );
  });
  const stopSort = sortable(kit, bar, {
    zone: ':scope>.pnx-ui-zone',
    item: '[data-bid]',
    axis: 'x',
    nearest: true,
    pad: 30,
    enabled: arranging,
    onDrop: ({ item, to }) => {
      const id = item.dataset.bid ?? '';
      const cur = prefs.get('bar');
      const next: Record<keyof BarZones, string[]> = {
        start: cur.start.filter((x) => x !== id),
        center: cur.center.filter((x) => x !== id),
        end: cur.end.filter((x) => x !== id),
        off: cur.off.filter((x) => x !== id),
      };
      const z = (to.zone.dataset.z ?? 'center') as keyof BarZones;
      next[z].splice(to.index, 0, id);
      ui.set('bar', next);
    },
  });
  const stopKey = installKeyStart(ui);
  const ro = new kit.env.win.ResizeObserver(fit);
  ro.observe(bar);
  return {
    el: bar,
    render,
    paint,
    fit,
    resetBar,
    items: () => items,
    stop: () => {
      stopSort();
      stopKey();
      ro.disconnect();
    },
  };
}
