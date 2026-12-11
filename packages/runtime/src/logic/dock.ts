// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import {
  type LayoutNode,
  type LayoutTree,
  PANEL_IDS,
  type PanelId,
  panelsOf,
  parseTree,
} from './layout-tree';

/** Where a dragged panel lands on an area: beside one of its edges, or stacked into it as a tab. */
export type Zone = 'left' | 'right' | 'top' | 'bottom' | 'center';

type Split = Extract<LayoutNode, { parts: unknown }>;
type Part = Split['parts'][number];

const MAX_PARTS = 4;
/** No part is made smaller than this share of its split, so a panel never vanishes by a drag. */
const MIN_RATIO = 10;
const isSplit = (n: LayoutNode): n is Split => 'parts' in n;

/** Ratios as whole numbers that add up to exactly 100, in the proportions given. */
export function normalize(ratios: readonly number[]): number[] {
  const sum = ratios.reduce((a, b) => a + b, 0) || 1;
  const out = ratios.map((r) => Math.max(1, Math.round((r / sum) * 100)));
  const drift = 100 - out.reduce((a, b) => a + b, 0);
  const big = out.indexOf(Math.max(...out));
  out[big] = (out[big] ?? 0) + drift;
  return out;
}

/** A split with its ratios made whole, or its only child when one part is left. */
function tidy(dir: Split['dir'], parts: readonly Part[]): LayoutNode | null {
  // A child split in the same direction joins its parent, so a row never holds a row.
  const flat: Part[] = [];
  for (const p of parts) {
    const n = p.node;
    if (isSplit(n) && n.dir === dir && parts.length - 1 + n.parts.length <= MAX_PARTS)
      for (const q of n.parts) flat.push({ ratio: (p.ratio * q.ratio) / 100, node: q.node });
    else flat.push(p);
  }
  if (flat.length === 0) return null;
  if (flat.length === 1) return flat[0]!.node;
  const ratios = normalize(flat.map((p) => p.ratio));
  return { dir, parts: flat.map((p, i) => ({ ratio: ratios[i]!, node: p.node })) };
}

/** The node without `panel`. Empty areas and one-part splits fold away. Null when nothing is left. */
export function removePanel(node: LayoutNode, panel: PanelId): LayoutNode | null {
  if (!isSplit(node)) {
    const rest = node.area.filter((p) => p !== panel);
    return rest.length === 0 ? null : { ...node, area: rest };
  }
  const kept: Part[] = [];
  for (const p of node.parts) {
    const n = removePanel(p.node, panel);
    if (n !== null) kept.push({ ratio: p.ratio, node: n });
  }
  return tidy(node.dir, kept);
}

const besideOf = (zone: Exclude<Zone, 'center'>) => ({
  dir: zone === 'left' || zone === 'right' ? ('row' as const) : ('column' as const),
  first: zone === 'left' || zone === 'top',
});

/** Panels of an area in the fixed order of `PANEL_IDS`, so the current slide is always the first tab. */
const ordered = (panels: readonly PanelId[]): PanelId[] =>
  PANEL_IDS.filter((p) => panels.includes(p));

/**
 * Where a drop in the middle of an area really goes. The tools belong under the current slide, so
 * they join it as a tab-less pair or go below any other area; the timer goes below too. Everything
 * else stacks as a tab.
 */
function centreOf(panel: PanelId, area: readonly PanelId[]): Zone {
  if (panel === 'tools') return area.includes('current') ? 'center' : 'bottom';
  return panel === 'timer' ? 'bottom' : 'center';
}

/** `panel` put into or beside `node`, the area of the target or the whole page. */
function dockAt(
  node: LayoutNode,
  panel: PanelId,
  page: boolean,
  asked: Zone,
  index?: number,
): LayoutNode {
  // A drop on a tab bar puts the panel there as a tab of its own, at that place among the tabs.
  if (index !== undefined && !isSplit(node)) {
    const list = [...node.area];
    list.splice(Math.max(0, Math.min(index, list.length)), 0, panel);
    return { area: list, tabs: true };
  }
  const zone = asked === 'center' && !isSplit(node) ? centreOf(panel, node.area) : asked;
  if (zone === 'center' && !isSplit(node)) return { area: ordered([...node.area, panel]) };
  const { dir, first } = besideOf(zone === 'center' ? 'bottom' : zone);
  const fresh: LayoutNode = { area: [panel] };
  const pair = first ? [fresh, node] : [node, fresh];
  // The page edge gets a quarter, an area is halved: a panel docked at the edge stays a side panel.
  const share = page ? 25 : 50;
  const ratios = first ? [share, 100 - share] : [100 - share, share];
  return (
    tidy(
      dir,
      pair.map((n, i) => ({ ratio: ratios[i]!, node: n })),
    ) ?? node
  );
}

/** `panel` put beside or into the area that holds `target`. `target` null means the whole page. */
function insert(
  node: LayoutNode,
  panel: PanelId,
  target: PanelId | null,
  zone: Zone,
  index?: number,
): LayoutNode {
  if (target === null) return dockAt(node, panel, true, zone);
  if (!isSplit(node) && node.area.includes(target)) return dockAt(node, panel, false, zone, index);
  if (!isSplit(node)) return node;
  const parts = node.parts.map((p) =>
    panelsOf(p.node).includes(target)
      ? { ratio: p.ratio, node: insert(p.node, panel, target, zone, index) }
      : p,
  );
  return tidy(node.dir, parts) ?? node;
}

/**
 * The tree with `panel` moved next to the area of `target` (or the page edge when `target` is
 * null). Null when the move means nothing or the result would not be a valid tree, so the caller
 * keeps the old arrangement.
 */
export function movePanel(
  tree: LayoutTree,
  panel: PanelId,
  target: PanelId | null,
  zone: Zone,
  /** A place among the tabs of the target's area (a drop on its tab bar). */
  index?: number,
): LayoutTree | null {
  if (target === panel) return null;
  const without = removePanel(tree.root, panel);
  if (without === null) return null;
  if (target !== null && !panelsOf(without).includes(target)) return null;
  const moved = parseTree({ v: 1, root: insert(without, panel, target, zone, index) });
  return moved === null || JSON.stringify(moved) === JSON.stringify(tree) ? null : moved;
}

/** The tree with `panel` taken out, or null when it was the last one that matters. */
export function closePanel(tree: LayoutTree, panel: PanelId): LayoutTree | null {
  const root = removePanel(tree.root, panel);
  return root === null ? null : parseTree({ v: 1, root });
}

/** Left and right swapped at every row, for the Swap the sides action. */
export function mirror(tree: LayoutTree): LayoutTree {
  const flip = (n: LayoutNode): LayoutNode =>
    isSplit(n)
      ? {
          dir: n.dir,
          parts: (n.dir === 'row' ? [...n.parts].reverse() : n.parts).map((p) => ({
            ratio: p.ratio,
            node: flip(p.node),
          })),
        }
      : n;
  return { v: 1, root: flip(tree.root) };
}

/** The split at `path` (indexes of parts from the root), or null. */
export function splitAt(tree: LayoutTree, path: readonly number[]): Split | null {
  let n: LayoutNode = tree.root;
  for (const i of path) {
    if (!isSplit(n)) return null;
    const next: LayoutNode | undefined = n.parts[i]?.node;
    if (next === undefined) return null;
    n = next;
  }
  return isSplit(n) ? n : null;
}

/**
 * The tree with the line after part `index` of the split at `path` moved so that the parts before
 * it end at `edge` percent of the split. Only the two neighbours change, and each keeps `MIN_RATIO`.
 */
export function setEdge(
  tree: LayoutTree,
  path: readonly number[],
  index: number,
  edge: number,
): LayoutTree {
  const walk = (n: LayoutNode, depth: number): LayoutNode => {
    if (!isSplit(n)) return n;
    if (depth < path.length)
      return {
        dir: n.dir,
        parts: n.parts.map((p, i) =>
          i === path[depth] ? { ...p, node: walk(p.node, depth + 1) } : p,
        ),
      };
    const a = n.parts[index];
    const b = n.parts[index + 1];
    if (a === undefined || b === undefined) return n;
    const before = n.parts.slice(0, index).reduce((s, p) => s + p.ratio, 0);
    const pair = a.ratio + b.ratio;
    // Two small parts share what they have; neither goes to zero.
    const lo = Math.min(MIN_RATIO, Math.floor(pair / 2));
    const first = Math.round(Math.max(lo, Math.min(pair - lo, edge - before)));
    return {
      dir: n.dir,
      parts: n.parts.map((p, i) =>
        i === index ? { ...p, ratio: first } : i === index + 1 ? { ...p, ratio: pair - first } : p,
      ),
    };
  };
  return { v: 1, root: walk(tree.root, 0) };
}

/** Path of the nearest split in `dir` around `panel`, and the index of the part that holds it. */
export function splitOf(
  tree: LayoutTree,
  panel: PanelId,
  dir: Split['dir'],
): { path: number[]; index: number } | null {
  let found: { path: number[]; index: number } | null = null;
  const walk = (n: LayoutNode, path: number[]): void => {
    if (!isSplit(n)) return;
    const at = n.parts.findIndex((p) => panelsOf(p.node).includes(panel));
    if (at === -1) return;
    if (n.dir === dir) found = { path, index: at };
    walk(n.parts[at]!.node, [...path, at]);
  };
  walk(tree.root, []);
  return found;
}

/** The part that holds `panel` in its nearest `dir` split grown by `delta` percent, taken from a neighbour. */
export function grow(
  tree: LayoutTree,
  panel: PanelId,
  dir: Split['dir'],
  delta: number,
): LayoutTree {
  const at = splitOf(tree, panel, dir);
  const split = at === null ? null : splitAt(tree, at.path);
  if (at === null || split === null) return tree;
  const { path, index } = at;
  const start = split.parts.slice(0, index).reduce((s, p) => s + p.ratio, 0);
  const own = split.parts[index]!.ratio;
  // The last part grows by moving the line before it; any other by moving the line after it.
  return index === split.parts.length - 1
    ? setEdge(tree, path, index - 1, start - delta)
    : setEdge(tree, path, index, start + own + delta);
}

/** The tree without the panels that are switched off, or null when nothing would be left. */
export function visible(tree: LayoutTree, off: readonly PanelId[]): LayoutTree | null {
  let root: LayoutNode | null = tree.root;
  for (const p of off) root = root === null ? null : removePanel(root, p);
  return root === null ? null : parseTree({ v: 1, root });
}
