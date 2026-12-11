// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { PRESETS, PRESET_NAMES, type Mode, type Preset, isMode } from './layout';
import type { SettingId } from './settings';

/** The panels of the speaker page that an arrangement places. The timer sits in the bar unless a tree places it. */
export const PANEL_IDS = ['current', 'next', 'notes', 'slides', 'tools', 'timer'] as const;
export type PanelId = (typeof PANEL_IDS)[number];

/** Panels shown together in one place, as tabs when there are several. */
interface Area {
  readonly area: readonly PanelId[];
  /**
   * Every panel of the area is a tab of its own, in the order given. Without it the tools sit under
   * the current slide and the slide list is a tab inside the notes, as in the presets.
   */
  readonly tabs?: true;
}

/** Children side by side (`row`) or on top of each other (`column`). Ratios are percents and add up to 100. */
interface Split {
  readonly dir: 'row' | 'column';
  readonly parts: readonly { readonly ratio: number; readonly node: LayoutNode }[];
}

export type LayoutNode = Area | Split;

/**
 * An arrangement as data: rows and columns of areas. The presets are named trees, the splitters
 * edit the ratios, and the page is drawn from the tree alone, so a layout that was dragged
 * together is the same kind of value as a preset.
 */
export interface LayoutTree {
  readonly v: 1;
  readonly root: LayoutNode;
}

const MAX_DEPTH = 4;
const MAX_PARTS = 4;
const SUM_SLACK = 1;
const isSplit = (n: LayoutNode): n is Split => 'parts' in n;

/** Every panel placed in the tree, in reading order. */
export function panelsOf(node: LayoutNode): PanelId[] {
  return isSplit(node) ? node.parts.flatMap((p) => panelsOf(p.node)) : [...node.area];
}

function areaProblem(ids: unknown[], seen: Set<string>): string | null {
  if (ids.length === 0) return 'empty area';
  for (const id of ids) {
    if (typeof id !== 'string' || !(PANEL_IDS as readonly string[]).includes(id)) return 'panel';
    if (seen.has(id)) return 'twice';
    seen.add(id);
  }
  return null;
}

function splitProblem(n: Record<string, unknown>, depth: number, seen: Set<string>): string | null {
  if ((n.dir !== 'row' && n.dir !== 'column') || !Array.isArray(n.parts)) return 'shape';
  const parts = n.parts as { ratio?: unknown; node?: unknown }[];
  if (parts.length < 2 || parts.length > MAX_PARTS) return 'parts';
  let sum = 0;
  for (const p of parts) {
    if (typeof p.ratio !== 'number' || !(p.ratio > 0 && p.ratio < 100)) return 'ratio';
    sum += p.ratio;
    const inner = nodeProblem(p.node, depth + 1, seen);
    if (inner !== null) return inner;
  }
  return Math.abs(sum - 100) <= SUM_SLACK ? null : 'sum';
}

function nodeProblem(node: unknown, depth: number, seen: Set<string>): string | null {
  if (typeof node !== 'object' || node === null || depth > MAX_DEPTH) return 'shape';
  const n = node as Record<string, unknown>;
  return Array.isArray(n.area)
    ? areaProblem(n.area as unknown[], seen)
    : splitProblem(n, depth, seen);
}

/** The tree if `raw` is a valid arrangement (a known version, known panels once each, one of current, next or notes placed), else null. */
export function parseTree(raw: unknown): LayoutTree | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const t = raw as { v?: unknown; root?: unknown };
  const seen = new Set<string>();
  if (t.v !== 1 || nodeProblem(t.root, 0, seen) !== null) return null;
  return ['current', 'next', 'notes'].some((p) => seen.has(p)) ? (raw as LayoutTree) : null;
}

const area = (...panels: PanelId[]): Area => ({ area: panels });
const part = (ratio: number, node: LayoutNode) => ({ ratio, node });

/** The tree of the five values a preset or a hand-made arrangement is described by. */
export function treeOf(v: {
  previewSide: string;
  splitX: string;
  splitY: string;
  showCurrent: string;
  nextPreview: string;
  showNotes: string;
}): LayoutTree {
  const x = Number(v.splitX);
  const y = Number(v.splitY);
  const side: LayoutNode[] = [];
  if (v.nextPreview === 'on') side.push(area('next'));
  if (v.showNotes === 'on') side.push(area('notes', 'slides'));
  const column: LayoutNode | null =
    side.length === 2
      ? {
          dir: 'column',
          parts: [part(y, side[0]!), part(100 - y, side[1]!)],
        }
      : (side[0] ?? null);
  const preview = v.showCurrent === 'on' ? area('current', 'tools') : null;
  if (preview === null) return { v: 1, root: column ?? area('notes') };
  if (column === null) return { v: 1, root: preview };
  const parts =
    v.previewSide === 'right'
      ? [part(100 - x, column), part(x, preview)]
      : [part(x, preview), part(100 - x, column)];
  return { v: 1, root: { dir: 'row', parts } };
}

/**
 * The two modes as trees. Notes first: the notes in the middle, the current slide with its tools
 * on the left, the next slide and the slide list on the right. Mark: the current slide large with
 * its tools, the next slide and the notes beside it.
 */
const MODE_TREES: Readonly<Record<Mode, LayoutTree>> = {
  'notes-first': {
    v: 1,
    root: {
      dir: 'row',
      parts: [
        part(28, area('current', 'tools')),
        part(44, area('notes')),
        part(28, { dir: 'column', parts: [part(40, area('next')), part(60, area('slides'))] }),
      ],
    },
  },
  mark: {
    v: 1,
    root: {
      dir: 'row',
      parts: [
        part(70, area('current', 'tools')),
        part(30, {
          dir: 'column',
          parts: [part(30, area('next')), part(70, area('notes', 'slides'))],
        }),
      ],
    },
  },
};

/** The named arrangements as trees. For the presets of values, `PRESETS` and these describe the same pages. */
export const PRESET_TREES = Object.fromEntries(
  PRESET_NAMES.map((name) => [
    name,
    isMode(name) ? MODE_TREES[name] : treeOf({ previewSide: 'left', ...PRESETS[name] }),
  ]),
) as Readonly<Record<Preset, LayoutTree>>;

/** What the page needs from a tree: which panels show, where the preview sits and the two split sizes. */
export interface Drawn {
  readonly current: boolean;
  readonly next: boolean;
  readonly notes: boolean;
  readonly side: 'left' | 'right';
  /** Width of the preview column in percent, or null when it is not beside another column. */
  readonly splitX: number | null;
  /** Height of the next slide in percent of its column, or null when it is not above the notes. */
  readonly splitY: number | null;
}

function find(node: LayoutNode, panel: PanelId): { split: Split; index: number } | null {
  if (!isSplit(node)) return null;
  const at = node.parts.findIndex((p) => panelsOf(p.node).includes(panel));
  if (at === -1) return null;
  return find(node.parts[at]!.node, panel) ?? { split: node, index: at };
}

/** The single place that reads a tree for drawing, so the page cannot disagree with it. */
export function drawn(tree: LayoutTree): Drawn {
  const placed = panelsOf(tree.root);
  const x = placed.includes('current') ? find(tree.root, 'current') : null;
  const row = x?.split.dir === 'row' ? x : null;
  const y = placed.includes('next') ? find(tree.root, 'next') : null;
  const col = y?.split.dir === 'column' ? y : null;
  return {
    current: placed.includes('current'),
    next: placed.includes('next'),
    notes: placed.includes('notes'),
    side: row === null || row.index === 0 ? 'left' : 'right',
    splitX: row === null ? null : (row.split.parts[row.index]?.ratio ?? null),
    splitY: col === null ? null : (col.split.parts[col.index]?.ratio ?? null),
  };
}

/** A copy of the tree with the ratio of the part that holds `panel` set, and its sibling set to the rest. */
export function withRatio(tree: LayoutTree, panel: PanelId, ratio: number): LayoutTree {
  const set = (node: LayoutNode): LayoutNode => {
    if (!isSplit(node)) return node;
    const at = node.parts.findIndex((p) => panelsOf(p.node).includes(panel));
    const direct = at !== -1 && node.parts[at] !== undefined && !isSplit(node.parts[at].node);
    return {
      dir: node.dir,
      parts: node.parts.map((p, i) => ({
        node: set(p.node),
        ratio: direct && node.parts.length === 2 ? (i === at ? ratio : 100 - ratio) : p.ratio,
      })),
    };
  };
  return { v: 1, root: set(tree.root) };
}

/** The six values a tree is built from, read through `get`. */
export const treeValues = (get: (id: SettingId) => string) => ({
  previewSide: get('previewSide'),
  splitX: get('splitX'),
  splitY: get('splitY'),
  showCurrent: get('showCurrent'),
  nextPreview: get('nextPreview'),
  showNotes: get('showNotes'),
});

/**
 * A splitter's new size, made by editing the ratio in the tree of the current values and reading
 * it back. A size that has no place in the tree (the panel it splits is hidden) stays as asked,
 * so it is kept for when the panel returns.
 */
export function splitThroughTree(
  get: (id: SettingId) => string,
  axis: 'x' | 'y',
  percent: number,
): number {
  const edited = drawn(
    withRatio(treeOf(treeValues(get)), axis === 'x' ? 'current' : 'next', percent),
  );
  return (axis === 'x' ? edited.splitX : edited.splitY) ?? percent;
}
