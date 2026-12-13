// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../../config/defaults';
import type { KeyValueStore } from '../../types';
import { DEFAULT_PREFS, type PrefId, type Prefs, readPrefs, samePref, validPref } from './prefs';

/** Version of the stored preferences. A stored version below this one is migrated on load. */
export const PREFS_VERSION = 1;

/** Storage key of the preferences blob of a version. */
export const prefsKey = (version: number): string =>
  `${DEFAULTS.storagePrefix}:speaker-prefs-v${version}`;

/** Storage key of the stored version number. */
export const PREFS_VERSION_KEY = `${DEFAULTS.storagePrefix}:speaker-prefs-version`;

/**
 * Keys that describe the look and survive a version change: theme, accent, sizes and colours.
 * Everything else (the bar, the timer mode, the layout, the toolbar) is dropped, because its
 * meaning may have changed.
 */
const KEPT_ON_MIGRATION: readonly PrefId[] = [
  'theme',
  'accent',
  'density',
  'displaySize',
  'notesSize',
  'tips',
  'cues',
  'cueIcons',
  'cueStyle',
];

/**
 * Settings of the speaker page before the preferences blob existed that held the arrangement:
 * the layout tree and modes, the old layout fields, the timer mode and the minimised panels.
 * They are dropped once; the look settings stay.
 */
export const LEGACY_DROPPED = [
  'timerMode',
  'dock',
  'modeNotesFirst',
  'modeMark',
  'minimized',
  'layout',
  'previewSide',
  'splitX',
  'splitY',
  'nextPreview',
  'showCurrent',
  'showNotes',
  'showTimer',
  'showSlides',
] as const;

const parse = (raw: string | null): unknown => {
  if (raw === null) return null;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
};

/** What a load found: the preferences, and whether the arrangement settings of the page must be dropped. */
export interface Loaded {
  readonly prefs: Prefs;
  readonly dropLegacy: boolean;
  /** Keys to write back: the new blob and version, and old blobs to remove (value null). */
  readonly writes: readonly (readonly [string, string | null])[];
}

/** Read and migrate the stored preferences. Pure: the caller applies `writes`. */
export function loadPrefs(read: (key: string) => string | null): Loaded {
  const ver = Number(read(PREFS_VERSION_KEY) ?? 0) || 0;
  if (ver === PREFS_VERSION)
    return { prefs: readPrefs(parse(read(prefsKey(ver)))), dropLegacy: false, writes: [] };
  const old = ver > 0 ? parse(read(prefsKey(ver))) : null;
  const kept: Record<string, unknown> = {};
  if (old && typeof old === 'object') {
    for (const id of KEPT_ON_MIGRATION) {
      const v = validPref(id, (old as Record<string, unknown>)[id]);
      if (v !== null) kept[id] = v;
    }
  }
  const prefs = readPrefs(kept);
  const writes: (readonly [string, string | null])[] = [
    [prefsKey(PREFS_VERSION), JSON.stringify(diffPrefs(prefs))],
    [PREFS_VERSION_KEY, String(PREFS_VERSION)],
  ];
  if (ver > 0 && ver !== PREFS_VERSION) writes.push([prefsKey(ver), null]);
  return { prefs, dropLegacy: ver === 0, writes };
}

/** Only the keys that differ from the defaults, so a later default change reaches the presenter. */
function diffPrefs(p: Prefs): Partial<Prefs> {
  const out: Record<string, unknown> = {};
  for (const id of Object.keys(DEFAULT_PREFS) as PrefId[])
    if (!samePref(p[id], DEFAULT_PREFS[id])) out[id] = p[id];
  return out;
}

/** The live preferences of the page. */
export interface PrefStore {
  readonly get: <K extends PrefId>(id: K) => Prefs[K];
  readonly all: () => Prefs;
  /** Set a value; returns the old one, or undefined when nothing changed. */
  readonly set: <K extends PrefId>(id: K, v: Prefs[K]) => Prefs[K] | undefined;
  readonly modified: (id: PrefId) => boolean;
  readonly subscribe: (fn: (id: PrefId) => void) => () => void;
}

/**
 * Preferences over a key-value store. Failing storage keeps changes until the page closes. `once`
 * holds values for this page load only, such as `?layout=`: they are read but never stored, and a
 * change of such a value replaces it. `suggested` holds what the deck suggests, used the same way
 * for the values the presenter has left at their defaults.
 */
export function createPrefStore(
  storage: KeyValueStore | null,
  dropLegacy: (ids: readonly string[]) => void,
  once: Partial<Prefs> = {},
  suggested: Partial<Prefs> = {},
): PrefStore {
  const read = (k: string): string | null => {
    try {
      return storage?.getItem(k) ?? null;
    } catch {
      return null;
    }
  };
  const write = (k: string, v: string | null): void => {
    try {
      if (v === null) storage?.removeItem?.(k);
      else storage?.setItem(k, v);
    } catch {
      // Storage is full or blocked: the value lasts for this page.
    }
  };
  const loaded = loadPrefs(read);
  for (const [k, v] of loaded.writes) write(k, v);
  if (loaded.dropLegacy) dropLegacy(LEGACY_DROPPED);
  let stored: Prefs = loaded.prefs;
  // A suggestion of the deck fills only what the presenter has not chosen, and is never stored.
  const fill = Object.fromEntries(
    Object.entries(suggested).filter(([k]) =>
      samePref(stored[k as PrefId], DEFAULT_PREFS[k as PrefId]),
    ),
  ) as Partial<Prefs>;
  const page: Partial<Prefs> = { ...fill, ...once };
  let cur: Prefs = { ...stored, ...page };
  let held = Object.keys(page).length > 0;
  const subs = new Set<(id: PrefId) => void>();
  return {
    get: (id) => cur[id],
    all: () => cur,
    set: (id, v) => {
      const old = cur[id];
      // The values of the address belong together: the first change to one of them keeps them all.
      const release = held && id in page;
      if (samePref(old, v) && !release) return undefined;
      cur = { ...cur, [id]: v };
      stored = release ? cur : { ...stored, [id]: v };
      if (release) held = false;
      write(prefsKey(PREFS_VERSION), JSON.stringify(diffPrefs(stored)));
      subs.forEach((fn) => {
        fn(id);
      });
      return old;
    },
    modified: (id) => !samePref(cur[id], DEFAULT_PREFS[id]),
    subscribe: (fn) => {
      subs.add(fn);
      return () => subs.delete(fn);
    },
  };
}
