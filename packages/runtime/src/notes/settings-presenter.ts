// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { PRESENT } from '../config/present';
import { h } from '../dom/h';
import type { Ctx } from './ctx';
import { notesPx } from './panel-font';
import { numberField, selectField, slider } from './settings-controls';
import type { Rows } from './settings-rows';

interface FieldRows {
  main: HTMLElement[];
  more: HTMLElement[];
}

/** The theme chooser row, present only when the deck has more than one variant. */
function themeRow(ctx: Ctx, rows: Rows): HTMLElement[] {
  const { env, t, settings, data } = ctx;
  if ((data.variants?.length ?? 0) <= 1) return [];
  return [
    rows.row(
      t('set.theme'),
      selectField(
        env,
        t('set.theme'),
        (data.variants ?? []).map((v) => ({ value: v.id, label: v.label })),
        () => settings.get('theme') || data.theme.name,
        (v) => settings.set('theme', v),
      ),
      'theme',
    ),
  ];
}

/** The "Presenter" group: scheme, theme, notes font, timer and pacing, then the rarer rows. */
export function presenterGroup(ctx: Ctx, rows: Rows, fields: FieldRows): HTMLElement {
  const { env, t, settings, data } = ctx;
  const { row, onOff, choice, group } = rows;
  const font = row(
    t('set.font'),
    slider(
      env,
      t('set.font'),
      DEFAULTS.notes.fontMin,
      DEFAULTS.notes.fontMax,
      DEFAULTS.notes.fontStep,
      () => settings.get('font'),
      (v) => settings.set('font', v),
      (v) => `${notesPx(v)} px`,
    ),
    'font',
  );
  const duration = row(
    t('set.duration'),
    numberField(
      env,
      t('set.duration'),
      () => settings.get('duration') || Math.round(data.durationSec / 60),
      (v) => settings.set('duration', v),
      600,
    ),
    'duration',
  );
  return group(
    t('set.presenter'),
    [
      row(t('set.scheme'), choice('scheme', 'set.scheme', ['auto', 'light', 'dark']), 'scheme'),
      ...themeRow(ctx, rows),
      font,
      h(env.doc, 'p', { class: 'pnx-shint' }, t('set.fontHint', { px: PRESENT.lecternPx })),
      row(
        t('set.timerMode'),
        choice('timerMode', 'set.timer', ['both', 'elapsed', 'remaining']),
        'timerMode',
      ),
      row(t('set.pacing'), onOff('pacing'), 'pacing'),
      ...fields.main,
    ],
    [
      duration,
      row(t('set.motion'), choice('motion', 'set.motion', ['auto', 'on', 'off']), 'motion'),
      ...fields.more,
    ],
  );
}
