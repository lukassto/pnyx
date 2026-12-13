// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { type Prefs, validPref } from './prefs';
import { type Node, type Panel, isSplit, mirror, panelsIn } from './tree';

const A = (...area: Panel[]): Node => ({ area });
const S = (dir: 'row' | 'column', ...parts: [number, Node][]): Node => ({
  dir,
  parts: parts.map(([ratio, node]) => ({ ratio, node })),
});

/** The built-in arrangements in the order the switcher lists them. Names come from the messages. */
export const PRESETS: Readonly<Record<string, Node>> = {
  'notes-first': S(
    'row',
    [28, A('current')],
    [44, A('notes', 'marks')],
    [28, S('column', [40, A('next')], [60, A('slides')])],
  ),
  'notes-left': S(
    'row',
    [38, A('notes', 'marks')],
    [62, S('column', [62, A('current')], [38, S('row', [45, A('next')], [55, A('slides')])])],
  ),
  mark: S(
    'row',
    [70, A('current')],
    [30, S('column', [30, A('next')], [70, A('notes', 'marks', 'slides')])],
  ),
  balanced: S(
    'row',
    [65, A('current')],
    [35, S('column', [35, A('next')], [65, A('notes', 'marks', 'slides')])],
  ),
  stage: S(
    'row',
    [35, A('current')],
    [65, S('column', [20, A('next')], [80, A('notes', 'marks', 'slides')])],
  ),
  notes: S(
    'row',
    [40, A('current')],
    [60, S('column', [25, A('next')], [75, A('notes', 'marks', 'slides')])],
  ),
  preview: S(
    'row',
    [75, A('current')],
    [25, S('column', [40, A('next')], [60, A('notes', 'marks', 'slides')])],
  ),
  next: S('column', [55, A('next')], [45, A('notes', 'marks', 'slides')]),
  'notes-only': A('notes', 'marks', 'slides'),
  minimal: S('row', [62, A('current')], [38, A('notes')]),
  ultra: S(
    'row',
    [36, A('current')],
    [28, A('notes', 'marks')],
    [36, S('column', [42, A('next')], [58, A('slides')])],
  ),
};

/** Id of the default arrangement. */
const DEFAULT_PRESET = 'notes-first';

/** The tree of a preset, falling back to the default. */
export const presetTree = (id: string): Node => PRESETS[id] ?? PRESETS[DEFAULT_PRESET]!;

/**
 * A tree saved by an earlier page, which had no marks panel: marks join the area of the notes, or
 * get an area of their own next to the slide list.
 */
export function withMarks(n: Node): Node {
  if (panelsIn(n).includes('marks')) return n;
  const host: Panel | null = panelsIn(n).includes('notes')
    ? 'notes'
    : panelsIn(n).includes('slides')
      ? 'slides'
      : null;
  if (!host) return n;
  const go = (x: Node): Node =>
    isSplit(x)
      ? { dir: x.dir, parts: x.parts.map((p) => ({ ratio: p.ratio, node: go(p.node) })) }
      : x.area.includes(host)
        ? {
            area: [
              ...x.area.slice(0, x.area.indexOf(host) + 1),
              'marks',
              ...x.area.slice(x.area.indexOf(host) + 1),
            ],
          }
        : x;
  return go(n);
}

/** `?layout=<preset>` in the address: that layout for this page load, never stored. */
export function urlPrefs(search: string): { layoutId?: string; tree?: null } {
  const id = new URLSearchParams(search).get('layout') ?? '';
  return id in PRESETS ? { layoutId: id, tree: null } : {};
}

/** Pixels per rem: the deck gives the notes size in rem, the speaker page keeps pixels. */
const REM_PX = 16;

/** What the `presenter` block of a deck suggests: a layout, the side of the slide and a notes size. */
export function deckPrefs(deck?: {
  readonly layout?: string;
  readonly side?: 'left' | 'right';
  readonly notesSize?: number;
}): Partial<Pick<Prefs, 'layoutId' | 'tree' | 'notesSize'>> {
  const out: { layoutId?: string; tree?: Node | null; notesSize?: number } = {};
  const known = deck?.layout !== undefined && deck.layout in PRESETS ? deck.layout : null;
  if (known !== null) {
    out.layoutId = known;
    out.tree = null;
  }
  if (deck?.side !== undefined) {
    const id = known ?? DEFAULT_PRESET;
    const tree = presetTree(id);
    const left = panelsIn(tree)[0] === 'current';
    if (left !== (deck.side === 'left')) {
      out.layoutId = id;
      out.tree = mirror(tree);
    }
  }
  const size =
    deck?.notesSize === undefined
      ? null
      : validPref('notesSize', Math.round(deck.notesSize * REM_PX));
  if (typeof size === 'number') out.notesSize = size;
  return out;
}
