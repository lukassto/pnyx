// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import * as C from '../../config/generated';
import { type Node, readNode } from './tree';

/** A hue and chroma pair; lightness comes from the theme unless `l` is set. */
export interface HueChroma {
  readonly h: number;
  readonly c: number;
  readonly l?: number | null;
}

/** The zones of the top bar with the item ids in each, and the hidden ones. */
export interface BarZones {
  readonly start: readonly string[];
  readonly center: readonly string[];
  readonly end: readonly string[];
  readonly off: readonly string[];
}

/** Cue kinds of the notes. */
export const CUE_KINDS = ['do', 'ask', 'point', 'pause', 'time', 'demo'] as const;
/** One cue kind. */
export type CueKind = (typeof CUE_KINDS)[number];

/**
 * Preferences of the speaker page interface that only this page reads. The look of what the
 * audience sees (pointer, laser, pen, marks) and the presenter behaviour keep their own settings,
 * which the deck page and the settings file share.
 */
export interface Prefs {
  readonly theme: 'graphite' | 'paper' | 'midnight' | 'auto';
  readonly accent: HueChroma;
  readonly density: 'comfortable' | 'compact';
  readonly notesSize: number;
  readonly displaySize: 'auto' | '1280' | '1440' | '1728' | '2560' | '3440';
  readonly tips: boolean;
  readonly timerMode: 'both' | 'elapsed' | 'remaining' | 'plan' | 'clock' | 'slide' | 'none';
  readonly tolerance: number;
  readonly timerStart: 'manual' | 'advance' | 'key';
  readonly clock24: '24' | '12';
  readonly tabTimer: boolean;
  readonly warnAt: 'off' | '2' | '5' | '10';
  readonly statusLabel: 'auto' | 'always' | 'dot';
  readonly bar: BarZones;
  readonly pins: readonly string[];
  readonly rail: readonly string[];
  readonly toolOrder: readonly string[];
  readonly dockPins: readonly string[];
  readonly clearOnChange: boolean;
  readonly recentLay: readonly string[];
  /** Ids of the palette commands run last, newest first. */
  readonly recentCmds: readonly string[];
  readonly nextMode: 'off' | 'single' | 'strip';
  readonly nextCount: number;
  readonly slideDefault: number;
  readonly budgetMode: 'spread' | 'fixed';
  readonly cueBudget: boolean;
  readonly budgetRing: boolean;
  /** Seconds per slide index that the presenter set by hand. */
  readonly overrides: Readonly<Record<string, number>>;
  readonly cues: Readonly<Record<CueKind, HueChroma>>;
  readonly cueIcons: boolean;
  readonly cueStyle: 'card' | 'line';
  readonly layoutScope: 'user' | 'project';
  readonly tree: Node | null;
  readonly panelsOff: readonly string[];
  readonly dock: 'bottom' | 'top' | 'left' | 'right';
  readonly layoutId: string;
  readonly areaTab: Readonly<Record<string, string>>;
  readonly minimised: readonly string[];
}

/** One preference key. */
export type PrefId = keyof Prefs;

const P = {
  hc: (h: number, c: number): HueChroma => ({ h, c }),
};

/** The defaults, from config/defaults.yaml. */
export const DEFAULT_PREFS: Prefs = {
  theme: C.ENV_SPEAKER_PREFS_THEME,
  accent: { h: C.ENV_SPEAKER_ACCENT_HUE, c: C.ENV_SPEAKER_ACCENT_CHROMA, l: null },
  density: C.ENV_SPEAKER_PREFS_DENSITY,
  notesSize: C.ENV_SPEAKER_PREFS_NOTES_SIZE_PX,
  displaySize: C.ENV_SPEAKER_PREFS_DISPLAY_SIZE,
  tips: true,
  timerMode: C.ENV_SPEAKER_PREFS_TIMER_MODE,
  tolerance: C.ENV_SPEAKER_PREFS_TOLERANCE_SEC,
  timerStart: C.ENV_SPEAKER_PREFS_TIMER_START,
  clock24: C.ENV_SPEAKER_PREFS_CLOCK,
  tabTimer: true,
  warnAt: C.ENV_SPEAKER_PREFS_WARN_AT_MIN,
  statusLabel: C.ENV_SPEAKER_PREFS_STATUS_LABEL,
  bar: {
    start: C.ENV_SPEAKER_PREFS_BAR_START,
    center: C.ENV_SPEAKER_PREFS_BAR_CENTER,
    end: C.ENV_SPEAKER_PREFS_BAR_END,
    off: [],
  },
  pins: C.ENV_SPEAKER_PREFS_PINS,
  rail: [],
  toolOrder: [],
  dockPins: [],
  clearOnChange: false,
  recentLay: [],
  recentCmds: [],
  nextMode: C.ENV_SPEAKER_PREFS_NEXT_MODE,
  nextCount: C.ENV_SPEAKER_PREFS_NEXT_COUNT,
  slideDefault: C.ENV_SPEAKER_PREFS_SLIDE_DEFAULT_SEC,
  budgetMode: C.ENV_SPEAKER_PREFS_BUDGET_MODE,
  cueBudget: true,
  budgetRing: true,
  overrides: {},
  cues: {
    do: P.hc(C.ENV_SPEAKER_CUES_DO_HUE, C.ENV_SPEAKER_CUES_DO_CHROMA),
    ask: P.hc(C.ENV_SPEAKER_CUES_ASK_HUE, C.ENV_SPEAKER_CUES_ASK_CHROMA),
    point: P.hc(C.ENV_SPEAKER_CUES_POINT_HUE, C.ENV_SPEAKER_CUES_POINT_CHROMA),
    pause: P.hc(C.ENV_SPEAKER_CUES_PAUSE_HUE, C.ENV_SPEAKER_CUES_PAUSE_CHROMA),
    time: P.hc(C.ENV_SPEAKER_CUES_TIME_HUE, C.ENV_SPEAKER_CUES_TIME_CHROMA),
    demo: P.hc(C.ENV_SPEAKER_CUES_DEMO_HUE, C.ENV_SPEAKER_CUES_DEMO_CHROMA),
  },
  cueIcons: true,
  cueStyle: C.ENV_SPEAKER_PREFS_CUE_STYLE,
  layoutScope: C.ENV_SPEAKER_PREFS_LAYOUT_SCOPE,
  tree: null,
  panelsOff: [],
  dock: C.ENV_SPEAKER_PREFS_DOCK,
  layoutId: C.ENV_SPEAKER_PREFS_LAYOUT_ID,
  areaTab: {},
  minimised: [],
};

const ENUMS: Partial<Record<PrefId, readonly string[]>> = {
  theme: ['graphite', 'paper', 'midnight', 'auto'],
  density: ['comfortable', 'compact'],
  displaySize: ['auto', '1280', '1440', '1728', '2560', '3440'],
  timerMode: ['both', 'elapsed', 'remaining', 'plan', 'clock', 'slide', 'none'],
  timerStart: ['manual', 'advance', 'key'],
  clock24: ['24', '12'],
  warnAt: ['off', '2', '5', '10'],
  statusLabel: ['auto', 'always', 'dot'],
  nextMode: ['off', 'single', 'strip'],
  budgetMode: ['spread', 'fixed'],
  cueStyle: ['card', 'line'],
  layoutScope: ['user', 'project'],
  dock: ['bottom', 'top', 'left', 'right'],
};

const RANGES: Partial<Record<PrefId, readonly [number, number]>> = {
  tolerance: [0, 600],
  nextCount: [2, 6],
  notesSize: [C.ENV_SPEAKER_PREFS_NOTES_SIZE_MIN, C.ENV_SPEAKER_PREFS_NOTES_SIZE_MAX],
  slideDefault: [10, 3600],
};

const isObj = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);
const isStrList = (x: unknown): x is string[] =>
  Array.isArray(x) && x.every((v) => typeof v === 'string');

function validHc(x: unknown): HueChroma | null {
  if (!isObj(x) || typeof x.h !== 'number' || typeof x.c !== 'number') return null;
  const l = typeof x.l === 'number' ? x.l : null;
  return { h: x.h, c: x.c, l };
}

function validBar(x: unknown): BarZones | null {
  if (!isObj(x)) return null;
  const zones = ['start', 'center', 'end', 'off'] as const;
  if (!zones.every((z) => x[z] === undefined || isStrList(x[z]))) return null;
  const get = (z: (typeof zones)[number]): string[] => (x[z] as string[] | undefined) ?? [];
  return { start: get('start'), center: get('center'), end: get('end'), off: get('off') };
}

function validCues(x: unknown): Prefs['cues'] | null {
  if (!isObj(x)) return null;
  const out = { ...DEFAULT_PREFS.cues } as Record<CueKind, HueChroma>;
  for (const k of CUE_KINDS) out[k] = validHc(x[k]) ?? out[k];
  return out;
}

const validNumMap = (x: unknown): Record<string, number> | null =>
  isObj(x) && Object.values(x).every((v) => typeof v === 'number' && v > 0)
    ? (x as Record<string, number>)
    : null;

const validStrMap = (x: unknown): Record<string, string> | null =>
  isObj(x) && Object.values(x).every((v) => typeof v === 'string')
    ? (x as Record<string, string>)
    : null;

const SPECIAL: Partial<Record<PrefId, (x: unknown) => unknown>> = {
  accent: validHc,
  bar: validBar,
  cues: validCues,
  overrides: validNumMap,
  areaTab: validStrMap,
  tree: (x) => (x === null ? x : readNode(x)),
};

/** The value if it fits the preference, else null. Trees are checked by the layout code. */
export function validPref(id: PrefId, raw: unknown): unknown {
  const special = SPECIAL[id];
  if (special) return special(raw);
  const def = DEFAULT_PREFS[id];
  const choices = ENUMS[id];
  if (choices) return typeof raw === 'string' && choices.includes(raw) ? raw : null;
  const range = RANGES[id];
  if (range) return typeof raw === 'number' && raw >= range[0] && raw <= range[1] ? raw : null;
  if (typeof def === 'boolean') return typeof raw === 'boolean' ? raw : null;
  if (Array.isArray(def)) return isStrList(raw) ? raw : null;
  return typeof raw === typeof def ? raw : null;
}

/** Preferences from untrusted stored data: each valid key kept, the rest at its default. */
export function readPrefs(raw: unknown): Prefs {
  const out: Record<string, unknown> = { ...DEFAULT_PREFS };
  if (!isObj(raw)) return out as unknown as Prefs;
  for (const id of Object.keys(DEFAULT_PREFS) as PrefId[]) {
    if (!(id in raw)) continue;
    const v = validPref(id, raw[id]);
    if (v !== null) out[id] = v;
  }
  return withFixedBar(out as unknown as Prefs);
}

/** The bar always holds the timer and the layout chip in a visible zone. */
export function withFixedBar(p: Prefs): Prefs {
  const { bar } = p;
  const shown = (id: string): boolean =>
    bar.start.includes(id) || bar.center.includes(id) || bar.end.includes(id);
  const off = bar.off.filter((x) => x !== 'layout' && x !== 'timer');
  const start = shown('layout') ? bar.start : [...bar.start, 'layout'];
  const center = shown('timer') ? bar.center : ['timer', ...bar.center];
  if (off.length === bar.off.length && start === bar.start && center === bar.center) return p;
  return { ...p, bar: { start, center, end: bar.end, off } };
}

/** Deep equality of two preference values. */
export const samePref = (a: unknown, b: unknown): boolean =>
  JSON.stringify(a) === JSON.stringify(b);
