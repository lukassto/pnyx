// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import {
  ENV_SPEAKER_ACCENTS,
  ENV_SPEAKER_CUE_CHROMA_MAX,
  LOOK_UI_THEME_PREVIEW_GRAPHITE,
  LOOK_UI_THEME_PREVIEW_MIDNIGHT,
  LOOK_UI_THEME_PREVIEW_PAPER,
} from '../../config/generated';
import { clockFormat } from '../bar/timer';
import { openColourPicker } from '../kit/cpick';
import { all, el, icon } from '../kit/dom';
import type { IconName } from '../kit/icon-data';
import { type ClockInput, mmss, paceOf, plannedSec } from '../logic/clock';
import { CUE_KINDS, type CueKind, type HueChroma, type Prefs } from '../logic/prefs';
import type { Ui } from '../ui';
import { pickerDeps, themeVar } from './controls';
import type { Ctl, CtlInput } from './types';

const THEMES = ['graphite', 'midnight', 'paper', 'auto'] as const;
const PREVIEW: Readonly<Record<string, readonly string[]>> = {
  graphite: LOOK_UI_THEME_PREVIEW_GRAPHITE,
  midnight: LOOK_UI_THEME_PREVIEW_MIDNIGHT,
  paper: LOOK_UI_THEME_PREVIEW_PAPER,
};

/** Radio cards: one per value, the chosen one checked. */
function cards(
  ui: Ui,
  cls: string,
  values: readonly string[],
  cur: () => unknown,
  card: (v: string) => HTMLElement,
): Ctl {
  const w = el(ui.doc, 'div', { class: `pnx-ui-cards ${cls}` });
  for (const v of values) {
    const c = card(v);
    c.dataset.v = v;
    c.setAttribute('role', 'radio');
    c.setAttribute('aria-checked', String(cur() === v));
    w.append(c);
  }
  const sync = (): void => {
    for (const c of all(w, '.pnx-ui-card'))
      c.setAttribute('aria-checked', String(c.dataset.v === cur()));
  };
  return { el: w, sync };
}

/** A small picture of a theme: page, panel and two lines in its colours, with the accent. */
function themePreview(ui: Ui, k: string): HTMLElement {
  const p = el(ui.doc, 'div', { class: 'pnx-ui-themeprev', 'data-v': k });
  const [bg, panel, line] = PREVIEW[k] ?? [];
  if (k === 'auto') {
    p.style.setProperty('--pnx-ui-tp-bg', LOOK_UI_THEME_PREVIEW_GRAPHITE[0]);
    p.style.setProperty('--pnx-ui-tp-bg2', LOOK_UI_THEME_PREVIEW_PAPER[0]);
    return p;
  }
  p.style.setProperty('--pnx-ui-tp-bg', bg ?? '');
  p.style.setProperty('--pnx-ui-tp-panel', panel ?? '');
  p.style.setProperty('--pnx-ui-tp-line', line ?? '');
  for (let i = 0; i < 4; i++) p.append(el(ui.doc, 'i'));
  return p;
}

/** The theme cards. */
export function themesCtl({ ui, b }: CtlInput): Ctl {
  const { doc, t } = ui;
  return cards(ui, 'c4', THEMES, b.get, (k) =>
    el(
      doc,
      'button',
      { type: 'button', class: 'pnx-ui-card', onclick: () => b.set(k) },
      themePreview(ui, k),
      el(doc, 'b', {}, t(`ui.settings.theme.${k}`)),
      el(doc, 'small', {}, t(`ui.settings.theme.${k}.d`)),
    ),
  );
}

const MODES: readonly Prefs['timerMode'][] = [
  'both',
  'elapsed',
  'remaining',
  'plan',
  'clock',
  'slide',
  'none',
];

/** The timer mode cards. Hovering one previews it in the Timer tab preview. */
export function modesCtl({ ui, b, preview }: CtlInput): Ctl {
  const { doc, t } = ui;
  const c = cards(ui, 'c3', MODES, b.get, (k) =>
    el(
      doc,
      'button',
      {
        type: 'button',
        class: 'pnx-ui-card',
        onclick: () => b.set(k),
        onpointerenter: () => preview(k),
        onpointerleave: () => preview(null),
      },
      el(doc, 'b', {}, t(`ui.timer.mode.${k}`)),
      el(doc, 'small', {}, t(`ui.settings.mode.${k}`)),
    ),
  );
  return {
    el: c.el,
    sync: () => {
      c.sync?.();
      preview(null);
    },
  };
}

/** Value, caption and note of the timer preview for a mode. */
function previewText(
  ui: Ui,
  c: ClockInput,
  mode: string,
  now: number,
): readonly [string, string, string] {
  const { t } = ui;
  const total = c.budget.total;
  const r = total - c.elapsed;
  const of = t('ui.settings.prev.of', { t: mmss(total) });
  const over = (r < 0 ? '+' : '') + mmss(r);
  const clock = clockFormat(ui);
  const pace = paceOf(c);
  switch (mode) {
    case 'both':
      return [
        mmss(c.elapsed),
        t(r < 0 ? 'ui.settings.prev.over' : 'ui.settings.prev.left', { t: over }),
        of,
      ];
    case 'elapsed':
      return [mmss(c.elapsed), t('ui.settings.prev.elapsed'), of];
    case 'remaining':
      return [over, t('ui.settings.prev.remaining'), r < 0 ? t('ui.settings.prev.past') : of];
    case 'plan':
      return [
        `${mmss(c.elapsed)} / ${mmss(plannedSec(c))}`,
        t('ui.settings.prev.actual'),
        t(`ui.pace.${pace.p}`, { t: mmss(pace.d) }),
      ];
    case 'clock':
      return [
        clock(now),
        t('ui.settings.prev.clock'),
        t('ui.settings.prev.ends', { t: clock(now + Math.max(0, r) * 1000) }),
      ];
    case 'slide':
      return [
        mmss(c.slideT),
        t('ui.settings.prev.slide'),
        t('ui.settings.prev.budget', { t: mmss(c.budget.sec[c.idx] ?? 0) }),
      ];
    default:
      return ['', t('ui.settings.prev.off'), t('ui.settings.prev.hidden')];
  }
}

/** The sticky preview of the Timer tab. `paint(mode)` shows a mode, or the chosen one with null. */
export function timerPreview(ui: Ui): { el: HTMLElement; paint: (mode?: string | null) => void } {
  const { doc } = ui;
  const v = el(doc, 'span', { class: 'v' });
  const l = el(doc, 'span', { class: 'l' });
  const r = el(doc, 'span', { class: 'r' });
  let shown: string | null = null;
  const paint = (mode?: string | null): void => {
    if (mode !== undefined) shown = mode;
    const m = shown ?? ui.prefs.get('timerMode');
    const [a, b, c] = previewText(ui, ui.talk.clock(), m, ui.env.clock.now());
    v.textContent = a || ui.t('ui.settings.prev.none');
    l.textContent = b;
    r.textContent = c;
  };
  paint(null);
  return {
    el: el(doc, 'div', { class: 'pnx-ui-tprev' }, el(doc, 'div', { class: 'big' }, v, l, r)),
    paint,
  };
}

const CUE_ICON: Readonly<Record<CueKind, IconName>> = {
  do: 'bolt',
  ask: 'ask',
  point: 'target',
  pause: 'pause',
  time: 'timer',
  demo: 'demo',
};
const CUE_ARG: Readonly<Partial<Record<CueKind, string>>> = { point: '3', pause: '5s', time: '2m' };

/** One sample cue card in the look of the notes panel. */
function sampleCard(ui: Ui, k: CueKind): HTMLElement {
  const { doc, t } = ui;
  const arg = CUE_ARG[k];
  const text = k === 'pause' ? '' : t(`ui.settings.cueSample.${k}`);
  const card = el(
    doc,
    'div',
    { class: `pnx-ui-cue-card${text ? '' : ' nt'}`, 'data-cue': k },
    el(
      doc,
      'div',
      { class: 'lab' },
      icon(doc, CUE_ICON[k]),
      t(`ui.cue.${k}`),
      arg ? el(doc, 'b', {}, arg) : null,
    ),
    text ? el(doc, 'div', { class: 'tx' }, text) : null,
  );
  const c = ui.prefs.get('cues')[k];
  card.style.setProperty('--cc-h', String(c.h));
  card.style.setProperty('--cc-c', String(c.c));
  return card;
}

/** The cue preview: a neutral sentence, then one card per kind. */
export function cuePreviewCtl({ ui }: CtlInput): Ctl {
  const w = el(ui.doc, 'div', { class: 'pnx-ui-cueprev' });
  const draw = (): void => {
    w.replaceChildren(
      el(ui.doc, 'p', {}, ui.t('ui.settings.cueSample.spoken')),
      ...CUE_KINDS.map((k) => sampleCard(ui, k)),
    );
  };
  draw();
  return { el: w, sync: draw, deps: ['cues', 'cueStyle', 'cueIcons'] };
}

/** One cue colour: the picker in accent mode with the cue lightness, chroma kept calm. */
export function cueColourCtl({ ui, row, b }: CtlInput): Ctl {
  const k = row.src.s === 'cue' ? row.src.k : 'do';
  const sw = el(ui.doc, 'i');
  const code = el(ui.doc, 'code');
  const cueL = (): number => themeVar(ui, '--pnx-ui-cue-l', 0.7);
  const cur = (): HueChroma => b.get() as HueChroma;
  const btn = el(
    ui.doc,
    'button',
    { type: 'button', class: 'pnx-ui-cswatch' },
    sw,
    el(ui.doc, 'span', {}, ui.t(`ui.cue.${k}`)),
    code,
  );
  const sync = (): void => {
    const c = cur();
    sw.style.setProperty('--cc-h', String(c.h));
    sw.style.setProperty('--cc-c', String(c.c));
    code.textContent = `H ${c.h}  C ${c.c}`;
  };
  btn.addEventListener('click', () =>
    openColourPicker(pickerDeps(ui), btn, {
      accent: true,
      value: { ...cur(), l: cueL() },
      palette: ENV_SPEAKER_ACCENTS.filter((a) => !('cue' in a)).map(
        (a) =>
          [
            ui.t(`ui.settings.accentName.${a.id}`),
            { h: a.hue, c: Math.min(a.chroma, ENV_SPEAKER_CUE_CHROMA_MAX), l: null },
          ] as const,
      ),
      recentKey: 'cue',
      onChange: (x) => {
        if (typeof x === 'string') return;
        b.set({ h: Math.round(x.h), c: Number(x.c.toFixed(3)) });
        sync();
      },
    }),
  );
  sync();
  return { el: btn, sync };
}
