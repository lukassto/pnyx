// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** The arrangements the presenter picks from. `custom` is what any hand change turns into. */
export const PRESET_NAMES = [
  'notes-first',
  'mark',
  'balanced',
  'stage',
  'notes',
  'preview',
  'next',
  'notes-only',
] as const;
export type Preset = (typeof PRESET_NAMES)[number];

/**
 * The two arrangements of a talk that one key flips between: the notes in the middle of the page,
 * or the current slide large with its drawing tools. Each is a tree of its own (see layout-tree.ts),
 * and its five values below only serve the one-column page and the Split view.
 */
export const MODES = ['notes-first', 'mark'] as const;
export type Mode = (typeof MODES)[number];
export const isMode = (name: string): name is Mode => (MODES as readonly string[]).includes(name);

/** The ids a preset writes. The side, the timer and the slide list are never part of one. */
export const MEMBERS = ['splitX', 'splitY', 'showCurrent', 'nextPreview', 'showNotes'] as const;
type Member = (typeof MEMBERS)[number];

/** Every id the layout reset puts back, and the layout export carries. */
export const LAYOUT_IDS = [
  'layout',
  'previewSide',
  ...MEMBERS,
  'showTimer',
  'showSlides',
  'dock',
  'minimized',
] as const;

/** The panels of which at least one stays on. */
export const PANELS = ['showCurrent', 'nextPreview', 'showNotes'] as const;

export const PRESETS: Readonly<Record<Preset, Readonly<Record<Member, string>>>> = {
  'notes-first': {
    splitX: '30',
    splitY: '25',
    showCurrent: 'on',
    nextPreview: 'on',
    showNotes: 'on',
  },
  mark: { splitX: '70', splitY: '30', showCurrent: 'on', nextPreview: 'on', showNotes: 'on' },
  balanced: { splitX: '65', splitY: '35', showCurrent: 'on', nextPreview: 'on', showNotes: 'on' },
  stage: { splitX: '35', splitY: '20', showCurrent: 'on', nextPreview: 'on', showNotes: 'on' },
  notes: { splitX: '40', splitY: '25', showCurrent: 'on', nextPreview: 'on', showNotes: 'on' },
  preview: { splitX: '75', splitY: '40', showCurrent: 'on', nextPreview: 'on', showNotes: 'on' },
  next: { splitX: '65', splitY: '55', showCurrent: 'off', nextPreview: 'on', showNotes: 'on' },
  'notes-only': {
    splitX: '65',
    splitY: '35',
    showCurrent: 'off',
    nextPreview: 'off',
    showNotes: 'on',
  },
};

/** Limits of the two splitters, in percent, and what the columns need at least, in pixels. */
export const SPLIT = {
  xMin: 30,
  xMax: 75,
  yMin: 20,
  yMax: 60,
  step: 5,
  /** Shift with an arrow key moves this many steps. */
  big: 2,
  previewMinPx: 360,
  sideMinPx: 300,
} as const;

/**
 * The preset whose values the given ones equal, or `custom`. The two modes are trees and are only
 * ever chosen by name, so values never turn into one.
 */
export function matchPreset(get: (id: Member) => string): Preset | 'custom' {
  return (
    PRESET_NAMES.find(
      (name) => !isMode(name) && MEMBERS.every((id) => get(id) === PRESETS[name][id]),
    ) ?? 'custom'
  );
}

/** The preset after `current` in the order of the list. `custom` goes to the first. */
export function nextPreset(current: string): Preset {
  const at = PRESET_NAMES.findIndex((n) => n === current);
  return PRESET_NAMES[(at + 1) % PRESET_NAMES.length] ?? 'balanced';
}

/** One splitter step from `value`, kept inside the limits and on the grid of steps. */
export function stepSplit(
  value: number,
  dir: 1 | -1,
  times: number,
  lo: number,
  hi: number,
): number {
  const next = Math.round((value + dir * times * SPLIT.step) / SPLIT.step) * SPLIT.step;
  return Math.max(lo, Math.min(hi, next));
}

/**
 * The preview width in percent that fits a grid of `widthPx`: the stored value snapped to a step
 * and held between the limits and what the two columns need. The stored value is never rewritten,
 * so a wider window gives the arrangement back.
 */
export function fitSplitX(percent: number, widthPx: number): number {
  const lo = Math.max(
    SPLIT.xMin,
    Math.ceil(((SPLIT.previewMinPx / widthPx) * 100) / SPLIT.step) * SPLIT.step,
  );
  const hi = Math.min(
    SPLIT.xMax,
    Math.floor((100 - (SPLIT.sideMinPx / widthPx) * 100) / SPLIT.step) * SPLIT.step,
  );
  return Math.max(Math.min(lo, hi), Math.min(hi, Math.round(percent / SPLIT.step) * SPLIT.step));
}

/** Whether at least one panel stays on when `id` is set to `value`. */
export function keepsPanel(
  get: (id: (typeof PANELS)[number]) => string,
  id: (typeof PANELS)[number],
  value: string,
): boolean {
  return PANELS.some((p) => (p === id ? value : get(p)) === 'on');
}

/** The deck's own wish for the speaker page, from the `presenter:` block of the frontmatter. */
export interface DeckLayout {
  readonly layout?: Preset;
  readonly side?: 'left' | 'right';
  /** Notes text size in rem. */
  readonly notesSize?: number;
}

/** The values a preset stands for, with the preset name itself, as the text a setting stores. */
const presetText = (name: string): Record<string, string> =>
  (PRESET_NAMES as readonly string[]).includes(name)
    ? { layout: name, ...PRESETS[name as Preset] }
    : {};

/** What the deck suggests, as setting values. A stored value of the presenter always beats these. */
export function deckDefaults(deck: DeckLayout | undefined): Record<string, string> {
  if (deck === undefined) return {};
  return {
    ...(deck.layout === undefined ? {} : presetText(deck.layout)),
    ...(deck.side === undefined ? {} : { previewSide: deck.side }),
    ...(deck.notesSize === undefined ? {} : { font: String(deck.notesSize) }),
  };
}

/** `?layout=notes` in the address: a preset for this page load only, never stored. */
export const urlLayout = (search: string): Record<string, string> =>
  presetText(new URLSearchParams(search).get('layout') ?? '');
