// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { IconName } from '../kit/icon-data';
import { el, icon } from '../kit/dom';
import type { MenuItem } from '../kit/pop';
import {
  type ClockInput,
  figuresOf,
  mmss,
  paceOf,
  remainingLevel,
  type RunState,
} from '../logic/clock';
import type { Prefs } from '../logic/prefs';
import type { Ui } from '../ui';

/** Display modes of the timer in menu order. */
export const TIMER_MODES: readonly Prefs['timerMode'][] = [
  'both',
  'elapsed',
  'remaining',
  'plan',
  'clock',
  'slide',
  'none',
];

/** Ways the timer can start. */
const TIMER_STARTS: readonly Prefs['timerStart'][] = ['manual', 'advance', 'key'];

const BUTTON: Readonly<Record<RunState, readonly [IconName, string, string]>> = {
  ready: ['play', 'ui.timer.tipStart', 'T'],
  run: ['pause', 'ui.timer.tipPause', 'T'],
  pause: ['play', 'ui.timer.tipResume', 'T'],
  done: ['reset', 'ui.timer.tipAgain', 'Shift+T'],
};

/** A wall clock formatter that follows the 12 or 24 hour preference. */
export function clockFormat(ui: Ui): (ms: number) => string {
  const cycle = ui.prefs.get('clock24') === '24' ? 'h23' : 'h12';
  const fmt = new Intl.DateTimeFormat(ui.data.lang || 'en', {
    hour: cycle === 'h23' ? '2-digit' : 'numeric',
    minute: '2-digit',
    hourCycle: cycle,
  });
  return (ms) => fmt.format(new Date(ms));
}

/** Timer start, pause, finish and reset with their toasts. */
export function timerOps(ui: Ui) {
  const { talk, toast, t } = ui;
  const start = (msg?: string): void => {
    if (talk.run() === 'ready') talk.toggle();
    toast(msg ?? t('ui.timer.started'));
    ui.act.render();
  };
  const reset = (): void => {
    talk.reset();
    toast(t('ui.timer.wasReset'));
    ui.act.render();
  };
  const startStop = (): void => {
    const run = talk.run();
    if (run === 'done') return reset();
    if (run === 'ready') return start();
    talk.toggle();
    if (run === 'run')
      toast(t('ui.timer.paused'), {
        undo: () => {
          talk.toggle();
          ui.act.render();
        },
      });
    else toast(t('ui.timer.resumed'));
    ui.act.render();
  };
  const finish = (): void => {
    const run = talk.run();
    if (run === 'ready' || run === 'done') return;
    talk.finish();
    toast(t('ui.timer.finished', { t: mmss(talk.clock().elapsed) }), {
      undo: () => {
        talk.unfinish(run === 'run');
        ui.act.render();
      },
    });
    ui.act.render();
  };
  return { start, reset, startStop, finish };
}

/** The timer menu: run controls, how it starts, how it shows, and the timer settings. */
function timerMenu(ui: Ui, anchor: Element): void {
  const { t, talk, prefs } = ui;
  const ops = timerOps(ui);
  const run = talk.run();
  const lead = {
    run: 'ui.timer.pause',
    ready: 'ui.timer.start',
    done: 'ui.timer.startAgain',
    pause: 'ui.timer.resume',
  }[run];
  const items: MenuItem[] = [
    { text: t(lead), icon: run === 'run' ? 'pause' : 'play', kbd: 'T', run: ops.startStop },
    { text: t('ui.timer.finish'), icon: 'check', run: ops.finish },
    { text: t('ui.timer.reset'), icon: 'reset', kbd: 'Shift+T', run: ops.reset },
    '-',
    { label: t('ui.timer.startLabel') },
    ...TIMER_STARTS.map((v) => ({
      text: t(`ui.timer.start.${v}`),
      checked: prefs.get('timerStart') === v,
      run: () => {
        ui.set('timerStart', v, t('ui.timer.startsToast', { how: t(`ui.timer.startInline.${v}`) }));
      },
    })),
    '-',
    { label: t('ui.timer.showAs') },
    ...TIMER_MODES.map((m) => ({
      text: t(`ui.timer.mode.${m}`),
      checked: prefs.get('timerMode') === m,
      run: () => {
        ui.set('timerMode', m, t('ui.timer.showsToast', { mode: t(`ui.timer.modeInline.${m}`) }));
      },
    })),
    '-',
    { text: t('ui.timer.settings'), icon: 'gear', run: () => ui.act.openSettings('timer') },
  ];
  ui.pops.menu(anchor, items, { align: 'center' });
}

/** The timer chip of the bar: start control, two figures and reset. */
export function buildTimer(ui: Ui): HTMLElement {
  const { doc, t } = ui;
  const ops = timerOps(ui);
  const tf = (cls: string, v: string, c: string): HTMLElement =>
    el(
      doc,
      'span',
      { class: `tf ${cls}` },
      el(doc, 'b', { class: v }),
      el(doc, 'small', { class: c }),
    );
  return el(
    doc,
    'div',
    { class: 'pnx-ui-timer', role: 'group' },
    el(doc, 'button', { type: 'button', class: 'tplay', onclick: ops.startStop }),
    el(
      doc,
      'button',
      {
        type: 'button',
        class: 'tbody',
        'data-tip': t('ui.timer.options'),
        'data-sub': t('ui.timer.optionsSub'),
        onclick: (e: MouseEvent) => {
          timerMenu(ui, e.currentTarget as Element);
        },
      },
      tf('p', 'tv', 'tc'),
      tf('s', 'tl', 'tc2'),
    ),
    el(
      doc,
      'button',
      {
        type: 'button',
        class: 'treset',
        'data-tip': t('ui.timer.resetTip'),
        'data-kbd': 'Shift+T',
        onclick: ops.reset,
      },
      icon(doc, 'reset'),
    ),
  );
}

const text = (root: Element, sel: string, v: string): void => {
  const n = root.querySelector(sel);
  if (n && n.textContent !== v) n.textContent = v;
};

/** Repaint the timer chip from the clock. */
export function paintTimer(
  ui: Ui,
  tm: HTMLElement,
  c: ClockInput,
  clock: (ms: number) => string,
): void {
  const { t, prefs, doc } = ui;
  const mode = prefs.get('timerMode');
  const f = figuresOf(c, mode, ui.env.clock.now(), clock);
  const lvl = remainingLevel(c, Number(prefs.get('warnAt')) * 60);
  if (f) {
    const [p, q] = f;
    const st = {
      ready: 'ui.timer.cap.ready',
      pause: 'ui.timer.cap.paused',
      done: 'ui.timer.cap.done',
      run: '',
    }[c.run];
    text(tm, '.tv', p.v);
    text(tm, '.tc', st ? t(st) : t(`ui.timer.cap.${p.c}`));
    text(tm, '.tl', q.v);
    text(tm, '.tc2', t(`ui.timer.cap.${q.c}`));
    tm.querySelector<HTMLElement>('.tf.p')!.dataset.rem = p.rem ? lvl : '';
    tm.querySelector<HTMLElement>('.tf.s')!.dataset.rem = q.rem ? lvl : '';
  }
  tm.dataset.mode = mode;
  tm.dataset.run = c.run;
  tm.dataset.pace = paceOf(c).p;
  tm.style.display = mode === 'none' ? 'none' : '';
  const rem = c.budget.total - c.elapsed;
  const tb = tm.querySelector<HTMLElement>('.tbody');
  if (tb) {
    const left =
      rem < 0 ? t('ui.timer.tipOver', { t: mmss(rem) }) : t('ui.timer.tipLeft', { t: mmss(rem) });
    tb.dataset.tip = t('ui.timer.tip', { e: mmss(c.elapsed), left, total: mmss(c.budget.total) });
    tb.dataset.sub = t('ui.timer.tipSub');
  }
  const b = tm.querySelector<HTMLElement>('.tplay');
  if (!b) return;
  const [name, tip, kbd] = BUTTON[c.run];
  if (b.dataset.s !== c.run) {
    const lbl =
      c.run === 'ready'
        ? t('ui.timer.startShort')
        : c.run === 'pause'
          ? t('ui.timer.resumeShort')
          : '';
    b.replaceChildren(icon(doc, name), el(doc, 'span', { class: 'lbl' }, lbl));
    b.dataset.s = c.run;
  }
  b.dataset.tip = t(tip);
  b.dataset.kbd = kbd;
}
