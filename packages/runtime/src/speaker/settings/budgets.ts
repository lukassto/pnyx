// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { clamp, el, ibtn } from '../kit/dom';
import { parseDuration } from '../logic/budget';
import { mmss } from '../logic/clock';
import type { Ui } from '../ui';
import { durationMin } from './bind';
import type { Ctl, CtlInput } from './types';

const MIN_SEC = 10;
const MAX_SEC = 3600;

/** Seconds typed as `2:30`, `3` (minutes), `90s`, `2m` or `1m30s`; null for an empty field. */
export function parseSlideTime(raw: string): number | null {
  const s = raw.trim();
  if (!s) return null;
  const ms = /^(\d+):(\d{1,2})$/.exec(s);
  if (ms) return Number(ms[1]) * 60 + Number(ms[2]);
  if (/^\d+$/.test(s)) return Number(s) * 60;
  return parseDuration(s.replace(/\s/g, ''));
}

/** The overrides without the one of slide `i`. */
const without = (o: Readonly<Record<string, number>>, i: number): Record<string, number> =>
  Object.fromEntries(Object.entries(o).filter(([k]) => k !== String(i)));

/** One slide row: number, title, time field, where the time comes from, and back to automatic. */
function slideRow(ui: Ui, i: number, title: string): HTMLElement {
  const { doc, t, prefs, talk } = ui;
  const b = talk.budget();
  const src = b.src[i] ?? 'auto';
  const auto = (): void => void prefs.set('overrides', without(prefs.get('overrides'), i));
  const input = el(doc, 'input', {
    value: mmss(b.sec[i] ?? 0),
    'data-tip': t('ui.settings.bud.fieldTip'),
  });
  input.addEventListener('change', () => {
    const v = parseSlideTime(input.value);
    if (v === null) auto();
    else prefs.set('overrides', { ...prefs.get('overrides'), [i]: clamp(v, MIN_SEC, MAX_SEC) });
  });
  return el(
    doc,
    'div',
    { class: 'pnx-ui-brow' },
    el(doc, 'span', { class: 'n' }, String(i + 1)),
    el(doc, 'span', { class: 'nm' }, title),
    input,
    el(doc, 'span', { class: 'src', 'data-s': src }, t(`ui.settings.bud.src.${src}`)),
    ibtn(doc, 'x', t('ui.settings.bud.auto'), auto),
  );
}

/** The table of slide times with the total and the plan. */
export function budgetsCtl({ ui }: CtlInput): Ctl {
  const { doc, t } = ui;
  const table = el(doc, 'div', { class: 'pnx-ui-btable' });
  const draw = (): void => {
    const head = el(
      doc,
      'div',
      { class: 'pnx-ui-brow hd' },
      el(doc, 'span'),
      el(doc, 'span', {}, t('ui.settings.bud.slide')),
      el(doc, 'span', { class: 'r' }, t('ui.settings.bud.time')),
      el(doc, 'span', { class: 'c' }, t('ui.settings.bud.from')),
      el(doc, 'span'),
    );
    const rows = ui.data.slides.map((s, i) => slideRow(ui, i, s.title));
    const foot = el(
      doc,
      'div',
      { class: 'pnx-ui-brow hd' },
      el(doc, 'span'),
      el(doc, 'span', {}, t('ui.settings.bud.total')),
      el(doc, 'span', { class: 'r tot' }, mmss(ui.talk.budget().total)),
      el(doc, 'span', { class: 'c' }, t('ui.settings.bud.plan', { n: durationMin(ui) })),
      el(doc, 'span'),
    );
    table.replaceChildren(head, ...rows, foot);
  };
  draw();
  return {
    el: table,
    sync: draw,
    deps: ['overrides', 'duration', 'slideDefault', 'budgetMode', 'cueBudget'],
  };
}
