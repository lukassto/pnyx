// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { type LayoutNode, type LayoutTree, parseTree } from '../../logic/layout-tree';
import { withMarks } from '../logic/presets';
import { type Node, isSplit, readNode } from '../logic/tree';

/** Toolbar edges a saved layout may carry. */
const DOCKS = ['bottom', 'top', 'left', 'right'] as const;
/** Where the toolbar of a layout sits. */
export type Dock = (typeof DOCKS)[number];

/** Who sees a saved layout: everyone on this machine, or one project only. */
export type SavedScope = 'user' | 'project';

/** What the speaker page keeps with a saved layout, next to its tree. */
export interface LayoutMeta {
  readonly scope: SavedScope;
  /** Id and title of the deck a project layout belongs to. */
  readonly project: string;
  readonly projectName: string;
  readonly dock: Dock | null;
  readonly used: number | null;
  readonly modified: number | null;
  readonly tags: readonly string[];
  /** Saved by this page: the tree carries the marks panel in the place of the tools. */
  readonly speaker: boolean;
}

const num = (x: unknown): number | null => (typeof x === 'number' && x > 0 ? x : null);
const str = (x: unknown): string => (typeof x === 'string' ? x : '');

/** The facts of a saved layout from stored data. A layout without them is the presenter's own. */
export function readMeta(raw: Readonly<Record<string, unknown>> | undefined): LayoutMeta {
  const m = raw ?? {};
  return {
    scope: m.scope === 'project' ? 'project' : 'user',
    project: str(m.project),
    projectName: str(m.projectName),
    dock: (DOCKS as readonly unknown[]).includes(m.dock) ? (m.dock as Dock) : null,
    used: num(m.used),
    modified: num(m.modified),
    tags: Array.isArray(m.tags) ? m.tags.filter((x): x is string => typeof x === 'string') : [],
    speaker: m.speaker === true,
  };
}

/** The facts as stored: plain JSON. */
export const writeMeta = (m: LayoutMeta): Record<string, unknown> => ({ ...m, speaker: true });

const SUM = 100;

function toOld(n: Node): LayoutNode {
  if (!isSplit(n)) return { area: n.area.map((p) => (p === 'marks' ? 'tools' : p)), tabs: true };
  const sum = n.parts.reduce((a, p) => a + p.ratio, 0) || 1;
  // Ratios that add up to 100 stay as they are, so the tree reads back unchanged.
  const k = Math.abs(sum - SUM) < 1 ? 1 : SUM / sum;
  return { dir: n.dir, parts: n.parts.map((p) => ({ ratio: p.ratio * k, node: toOld(p.node) })) };
}

/**
 * The tree of this page in the format of the saved layouts. Every area keeps its tabs in order
 * and the marks panel takes the place of the tools, so reading it back gives the same tree.
 * Null when the saved format cannot hold it (too deep, too many parts, no main panel).
 */
export const toSaved = (n: Node): LayoutTree | null => parseTree({ v: 1, root: toOld(n) });

/** Panel ids of the saved format that this page can draw (the tools panel becomes the marks panel). */
const DRAWN = new Set(['current', 'next', 'notes', 'slides', 'tools']);

/** The panels a saved tree names that this page cannot draw, each once, in reading order. */
export function missingPanels(t: LayoutTree): string[] {
  const out = new Set<string>();
  const walk = (n: LayoutNode): void => {
    if ('parts' in n) for (const p of n.parts) walk(p.node);
    else for (const id of (n as OldArea).area) if (!DRAWN.has(id)) out.add(id);
  };
  walk(t.root);
  return [...out];
}

interface OldArea {
  readonly area: readonly string[];
  readonly tabs?: true;
}

function fromOld(n: LayoutNode, speaker: boolean): unknown {
  if ('parts' in n)
    return {
      dir: n.dir,
      parts: n.parts.map((p) => ({ ratio: p.ratio, node: fromOld(p.node, speaker) })),
    };
  const a = n as OldArea;
  // The toolbar floats over the slide and the timer sits in the bar, so neither takes room.
  const area = speaker
    ? a.area.map((p) => (p === 'tools' ? 'marks' : p))
    : a.area.filter((p) => p !== 'tools');
  return { area: area.filter((p) => p !== 'timer') };
}

/** The tree of this page from a saved layout. Layouts from the earlier page get a marks panel next to the notes. */
export function fromSaved(t: LayoutTree, speaker: boolean): Node | null {
  const n = readNode(fromOld(t.root, speaker));
  return n && (speaker ? n : withMarks(n));
}
