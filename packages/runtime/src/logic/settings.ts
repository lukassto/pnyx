// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type { KeyValueStore } from '../types';
import { type Field, fieldValue, keyOfField } from './fields';
import { type Look, LOOK_FIELDS, type LookId } from './look';
import { oldKeyWrites } from './migrate';
import { LOCAL_FIELDS, type Local, type LocalId } from './presenter';

type Scope = 'global' | 'deck';

/** One setting: where it lives, what it falls back to and how it is read and written. */
interface Def<V> {
  readonly key: string;
  readonly scope: Scope;
  readonly fallback: V;
  parse(raw: string): V | null;
  format(v: V): string;
}

const oneOf = <T extends string>(
  key: string,
  scope: Scope,
  options: readonly T[],
  fallback: T,
): Def<T> => ({
  key,
  scope,
  fallback,
  parse: (raw) => ((options as readonly string[]).includes(raw) ? (raw as T) : null),
  format: (v) => v,
});

const range = (
  key: string,
  scope: Scope,
  lo: number,
  hi: number,
  fallback: number,
): Def<number> => ({
  key,
  scope,
  fallback,
  parse: (raw) => {
    const n = Number(raw);
    return raw.trim() !== '' && Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : null;
  },
  format: String,
});

const text = (key: string, scope: Scope, max: number): Def<string> => ({
  key,
  scope,
  fallback: '',
  parse: (raw) => (raw.length <= max && /^[\w .-]*$/.test(raw) ? raw : null),
  format: (v) => v,
});

/** JSON of at most `max` characters, for arrangements. What it means is checked where it is read. */
const json = (key: string, max: number): Def<string> => ({
  key,
  scope: 'global',
  fallback: '',
  parse: (raw) => {
    if (raw.length > max) return null;
    try {
      const v: unknown = JSON.parse(raw);
      return typeof v === 'object' && v !== null ? raw : null;
    } catch {
      return null;
    }
  },
  format: (v) => v,
});

/** A table setting: stored as its own key, valid values and default come from its table row. */
const fieldDef = (f: Field): Def<string> => ({
  key: keyOfField(f.id),
  scope: 'global',
  fallback: f.fallback,
  parse: (raw) => fieldValue(f, raw),
  format: (v) => v,
});

const fieldDefs = Object.fromEntries(
  [...LOOK_FIELDS, ...LOCAL_FIELDS].map((f) => [f.id, fieldDef(f)]),
) as Record<LookId | LocalId, Def<string>>;

/** The whole look as it stands in the settings, for the deck and the sync message. */
/** The presenter settings of the table as they stand, for export. */
export const localOf = (s: Pick<Settings, 'get'>): Local =>
  Object.fromEntries(LOCAL_FIELDS.map((f) => [f.id, s.get(f.id)])) as Local;

export const lookOf = (s: Pick<Settings, 'get'>): Look =>
  Object.fromEntries(LOOK_FIELDS.map((f) => [f.id, s.get(f.id)])) as Look;

const { fontMin, fontMax, fontDefault } = DEFAULTS.notes;
/** A layout tree has at most six panels in four levels, which stays far below this. */
const TREE_CHARS = 4000;
const flag = (key: string): Def<'on' | 'off'> => oneOf(key, 'deck', ['on', 'off'], 'on');

/** The catalogue. Keys are the contract documented in the runtime reference. */
export const SETTINGS = {
  scheme: oneOf('chrome-scheme', 'global', ['auto', 'light', 'dark'], 'auto'),
  theme: text('theme', 'global', 40),
  font: range('font', 'global', fontMin, fontMax, fontDefault),
  timerMode: oneOf('timer-mode', 'global', ['both', 'elapsed', 'remaining'], 'both'),
  duration: range('duration', 'deck', 0, 600, 0),
  pacing: oneOf('pacing', 'global', ['on', 'off'], 'on'),
  mirrorDraw: flag('mirror-draw'),
  mirrorMarks: flag('mirror-marks'),
  mirrorLive: flag('mirror-live'),
  mirrorPointer: flag('mirror-pointer'),
  ...fieldDefs,
  motion: oneOf('motion', 'global', ['auto', 'on', 'off'], 'auto'),
  view: oneOf('view', 'global', ['', 'deck', 'presenter', 'split'], ''),
  dock: json('layout-tree-v1', TREE_CHARS),
  modeNotesFirst: json('mode-notes-first-v1', TREE_CHARS),
  modeMark: json('mode-mark-v1', TREE_CHARS),
  myLayouts: json('my-layouts-v1', TREE_CHARS * 8),
  paletteRecent: json('palette-recent', TREE_CHARS),
  minimized: json('minimized-v1', TREE_CHARS),
} as const;

export type SettingId = keyof typeof SETTINGS;
type ValueOf<K extends SettingId> = (typeof SETTINGS)[K] extends Def<infer V> ? V : never;

/** Typed access to the stored settings, with change notifications. */
export interface Settings {
  get<K extends SettingId>(id: K): ValueOf<K>;
  set<K extends SettingId>(id: K, value: ValueOf<K>): void;
  /** The stored text of a setting, or null while it has its default. */
  raw(id: SettingId): string | null;
  /** Store text (null removes it). `quiet` leaves the listeners alone, for bulk changes. */
  write(id: SettingId, raw: string | null, quiet?: boolean): void;
  /** Called after a `storage` event, with the key that changed (null when everything may have). */
  refresh(storageKey: string | null): void;
  subscribe(fn: (id: SettingId | null) => void): () => void;
  /** The storage key of a setting, for tests and the docs. */
  keyOf(id: SettingId): string;
}

/** The store with every failure swallowed: blocked or full storage means the change lasts until the page closes. */
function guarded(storage: KeyValueStore | null) {
  return {
    read(key: string): string | null {
      try {
        return storage?.getItem(key) ?? null;
      } catch {
        return null;
      }
    },
    write(key: string, raw: string | null): void {
      try {
        if (raw === null) storage?.removeItem?.(key);
        else storage?.setItem(key, raw);
      } catch {
        // Nothing to do: the value stays where it was.
      }
    },
  };
}

/**
 * The settings of one deck over a key-value store. A missing or failing store means defaults.
 * Two read-only layers sit around the store: `deckDefaults` come after a stored value and before
 * the built-in default, `once` comes before a stored value and lasts until that setting is
 * changed, so an address can show an arrangement without saving it.
 */
export function createSettings(
  storage: KeyValueStore | null,
  deckId: string,
  deckDefaults: Readonly<Record<string, string>> = {},
  once: Readonly<Record<string, string>> = {},
): Settings {
  const top = new Map(Object.entries(once));
  const listeners = new Set<(id: SettingId | null) => void>();
  const emit = (id: SettingId | null): void => listeners.forEach((fn) => fn(id));
  const keyOf = (id: SettingId): string => {
    const d = SETTINGS[id];
    return d.scope === 'deck'
      ? `${DEFAULTS.storagePrefix}:${deckId}:${d.key}`
      : `${DEFAULTS.storagePrefix}:${d.key}`;
  };
  const safe = guarded(storage);
  const rawOf = (id: SettingId): string | null => safe.read(keyOf(id));
  const put = (id: SettingId, raw: string | null): void => safe.write(keyOf(id), raw);
  // Settings of an earlier version move to their new keys once, before the first read.
  for (const [k, v] of oldKeyWrites(safe.read, DEFAULTS.storagePrefix, keyOf)) safe.write(k, v);
  const get = <K extends SettingId>(id: K): ValueOf<K> => {
    const d = SETTINGS[id] as Def<ValueOf<K>>;
    const raw = top.get(id) ?? rawOf(id) ?? deckDefaults[id] ?? null;
    return (raw === null ? null : d.parse(raw)) ?? d.fallback;
  };
  const write = (id: SettingId, raw: string | null, quiet = false): void => {
    // A change belongs to the presenter from now on, so the one-off value of that setting is over.
    top.delete(id);
    put(id, raw);
    if (!quiet) emit(id);
  };
  return {
    get,
    set: (id, value) => write(id, (SETTINGS[id] as Def<typeof value>).format(value)),
    raw: rawOf,
    write,
    refresh: (key) => {
      const hit = (Object.keys(SETTINGS) as SettingId[]).find((id) => keyOf(id) === key);
      if (key === null || hit) emit(hit ?? null);
    },
    subscribe: (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    keyOf,
  };
}

/** Whether animations are off: `?static` always wins, then the setting, then the system choice. */
export const motionOff = (
  motion: 'auto' | 'on' | 'off',
  systemReduced: boolean,
  urlStatic: boolean,
): boolean => urlStatic || (motion === 'auto' ? systemReduced : motion === 'on');
