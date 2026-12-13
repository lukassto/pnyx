// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { SettingId } from '../../logic/settings';
import { DEFAULT_PREFS, type PrefId, samePref } from '../logic/prefs';
import type { Ui } from '../ui';
import type { Row, Source } from './rows';

/** Which store a change notice came from, and the id it names (null: anything may have changed). */
export type Change =
  | { readonly store: 'pref'; readonly id: PrefId }
  | { readonly store: 'set'; readonly id: SettingId | null };

/** Read, write and reset one row's value, wherever it lives. */
export interface Binding {
  readonly get: () => unknown;
  readonly set: (v: unknown) => void;
  readonly modified: () => boolean;
  /** Back to the default. Returns what puts the value before back. */
  readonly reset: () => () => void;
  /** Whether a change notice is about this value. */
  readonly hit: (c: Change) => boolean;
}

const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

function prefBinding(ui: Ui, id: PrefId): Binding {
  const { prefs } = ui;
  return {
    get: () => prefs.get(id),
    set: (v) => void prefs.set(id, v as never),
    modified: () => prefs.modified(id),
    reset: () => {
      const before = prefs.get(id);
      prefs.set(id, copy(DEFAULT_PREFS[id]));
      return () => void prefs.set(id, before);
    },
    hit: (c) => c.store === 'pref' && c.id === id,
  };
}

/** A product setting: stored as text, its default is no stored text. */
function settingBinding(
  ui: Ui,
  id: SettingId,
  get?: () => unknown,
  put?: (v: unknown) => void,
): Binding {
  const { settings } = ui;
  return {
    get: get ?? (() => settings.get(id)),
    set: put ?? ((v) => settings.set(id, v as never)),
    modified: () => settings.raw(id) !== null,
    reset: () => {
      const before = settings.raw(id);
      settings.write(id, null);
      return () => settings.write(id, before);
    },
    hit: (c) => c.store === 'set' && (c.id === null || c.id === id),
  };
}

function cueBinding(ui: Ui, k: keyof typeof DEFAULT_PREFS.cues): Binding {
  const { prefs } = ui;
  const put = (v: unknown): void =>
    void prefs.set('cues', {
      ...prefs.get('cues'),
      [k]: v as (typeof DEFAULT_PREFS.cues)[typeof k],
    });
  return {
    get: () => prefs.get('cues')[k],
    set: put,
    modified: () => !samePref(prefs.get('cues')[k], DEFAULT_PREFS.cues[k]),
    reset: () => {
      const before = prefs.get('cues')[k];
      put(copy(DEFAULT_PREFS.cues[k]));
      return () => put(before);
    },
    hit: (c) => c.store === 'pref' && c.id === 'cues',
  };
}

/** The planned duration in minutes: the presenter's value, else the deck's own. */
export function durationMin(ui: Ui): number {
  return ui.settings.get('duration') || Math.round(ui.data.durationSec / 60);
}

/** Whether layout changes animate: the setting, or the system preference while it is automatic. */
function motionOn(ui: Ui): boolean {
  const m = ui.settings.get('motion');
  if (m !== 'auto') return m === 'on';
  return !ui.env.win.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const NOTHING: Binding = {
  get: () => undefined,
  set: () => undefined,
  modified: () => false,
  reset: () => () => undefined,
  hit: () => false,
};

/** The binding of a row source. */
export function bind(ui: Ui, src: Source): Binding {
  switch (src.s) {
    case 'pref':
      return prefBinding(ui, src.id);
    case 'set':
      return settingBinding(ui, src.id);
    case 'cue':
      return cueBinding(ui, src.k);
    case 'duration':
      return settingBinding(
        ui,
        'duration',
        () => durationMin(ui),
        (v) => ui.settings.set('duration', Number(v)),
      );
    case 'motion':
      return settingBinding(
        ui,
        'motion',
        () => motionOn(ui),
        (v) => ui.settings.set('motion', v ? 'on' : 'off'),
      );
    default:
      return NOTHING;
  }
}

/** Whether a row counts as changed: it has a reset and differs from its default. */
export const isModified = (row: Row, b: Binding): boolean => !row.noreset && b.modified();
