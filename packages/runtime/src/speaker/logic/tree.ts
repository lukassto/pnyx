// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Panels of the speaker page. The toolbar floats over the current slide and the timer sits in the bar. */
export const PANELS = ['current', 'notes', 'next', 'slides', 'marks'] as const;
/** One panel id. */
export type Panel = (typeof PANELS)[number];

/** Panels shown together in one place, as tabs when there are several. */
export interface Area {
  readonly area: readonly Panel[];
}

/** Children side by side (`row`) or on top of each other (`column`), with ratios that add up to 100. */
export interface Split {
  readonly dir: 'row' | 'column';
  readonly parts: readonly { readonly ratio: number; readonly node: Node }[];
}

/** A node of an arrangement. */
export type Node = Area | Split;

/** Whether a node is a split. */
export const isSplit = (n: Node): n is Split => 'parts' in n;

/** Every panel in reading order. */
export function panelsIn(n: Node): Panel[] {
  return isSplit(n) ? n.parts.flatMap((p) => panelsIn(p.node)) : [...n.area];
}

/** The key of an area: its panels joined with `+`. */
export const areaKey = (a: Area): string => a.area.join('+');

/** The node at a dotted path of part indexes, such as `0.1.`. */
export function nodeAt(tree: Node, path: string): Node | null {
  let n: Node = tree;
  for (const s of path.split('.').filter(Boolean)) {
    if (!isSplit(n)) return null;
    const next = n.parts[Number(s)];
    if (!next) return null;
    n = next.node;
  }
  return n;
}

/** The tree with only the panels `keep` accepts; empty areas go and a split of one collapses. */
export function prune(n: Node, keep: (id: Panel) => boolean): Node | null {
  if (!isSplit(n)) {
    const area = n.area.filter(keep);
    return area.length ? { area } : null;
  }
  const parts = n.parts
    .map((p) => ({ ratio: p.ratio, node: prune(p.node, keep) }))
    .filter((p): p is { ratio: number; node: Node } => p.node !== null);
  if (!parts.length) return null;
  if (parts.length === 1) return (parts[0] as { node: Node }).node;
  const sum = parts.reduce((a, p) => a + p.ratio, 0);
  return { dir: n.dir, parts: parts.map((p) => ({ ratio: (p.ratio * 100) / sum, node: p.node })) };
}

/** Left and right swapped at every level. */
export function mirror(n: Node): Node {
  if (!isSplit(n)) return n;
  const parts = n.dir === 'row' ? [...n.parts].reverse() : n.parts;
  return { dir: n.dir, parts: parts.map((p) => ({ ratio: p.ratio, node: mirror(p.node) })) };
}

/** The tree with the ratios of one split replaced. */
export function withRatios(tree: Node, path: string, ratios: readonly number[]): Node {
  const go = (n: Node, rest: string[]): Node => {
    if (!isSplit(n)) return n;
    if (!rest.length)
      return {
        dir: n.dir,
        parts: n.parts.map((p, i) => ({ ratio: ratios[i] ?? p.ratio, node: p.node })),
      };
    const [head, ...tail] = rest;
    return {
      dir: n.dir,
      parts: n.parts.map((p, i) =>
        String(i) === head ? { ratio: p.ratio, node: go(p.node, tail) } : p,
      ),
    };
  };
  return go(tree, path.split('.').filter(Boolean));
}

/** Where a dragged panel lands. */
export type Drop =
  | { readonly z: 'page-left' | 'page-right' | 'page-top' | 'page-bottom' }
  | {
      readonly z: 'tabs';
      readonly anchor: Panel;
      readonly order: readonly Panel[];
      readonly idx: number;
    }
  | { readonly z: 'left' | 'right' | 'top' | 'bottom' | 'center'; readonly anchor: Panel };

const map = (n: Node, f: (a: Area) => Node): Node =>
  isSplit(n)
    ? { dir: n.dir, parts: n.parts.map((p) => ({ ratio: p.ratio, node: map(p.node, f) })) }
    : f(n);

/**
 * Move a panel: to a page edge (30 percent of the page), into a tab row at an index, stacked as a
 * tab of another area, or beside another area at one of its edges (half of it). Returns null when
 * the drop changes nothing.
 */
export function dropPanel(tree: Node, id: Panel, d: Drop): Node | null {
  const rest = prune(tree, (x) => x !== id);
  const nw: Area = { area: [id] };
  if (d.z.startsWith('page-')) {
    const k = d.z.slice(5);
    if (!rest) return nw;
    const dir = k === 'left' || k === 'right' ? 'row' : 'column';
    const first = k === 'left' || k === 'top';
    return {
      dir,
      parts: first
        ? [
            { ratio: 30, node: nw },
            { ratio: 70, node: rest },
          ]
        : [
            { ratio: 70, node: rest },
            { ratio: 30, node: nw },
          ],
    };
  }
  if (!rest || !('anchor' in d) || d.anchor === id) return null;
  if (d.z === 'tabs') {
    const order = d.order.filter((x) => x !== id);
    order.splice(d.idx, 0, id);
    return map(rest, (a) => (a.area.includes(d.anchor) ? { area: order } : a));
  }
  return map(rest, (a) => {
    if (!a.area.includes(d.anchor)) return a;
    if (d.z === 'center') return { area: [...a.area, id] };
    const dir = d.z === 'left' || d.z === 'right' ? 'row' : 'column';
    const first = d.z === 'left' || d.z === 'top';
    return {
      dir,
      parts: first
        ? [
            { ratio: 50, node: nw },
            { ratio: 50, node: a },
          ]
        : [
            { ratio: 50, node: a },
            { ratio: 50, node: nw },
          ],
    };
  });
}

/** The tree with the two parts of a split given equal room. */
export function evenOut(tree: Node, path: string, i: number): Node {
  const n = nodeAt(tree, path);
  if (!n || !isSplit(n)) return tree;
  const a = n.parts[i];
  const b = n.parts[i + 1];
  if (!a || !b) return tree;
  const half = (a.ratio + b.ratio) / 2;
  return withRatios(
    tree,
    path,
    n.parts.map((p, k) => (k === i || k === i + 1 ? half : p.ratio)),
  );
}

/** A tree from untrusted data, or null. Unknown panels are dropped, each panel kept once. */
export function readNode(raw: unknown, depth = 0): Node | null {
  if (typeof raw !== 'object' || raw === null || depth > 5) return null;
  const r = raw as Record<string, unknown>;
  if (Array.isArray(r.area)) {
    const ids = r.area.filter(
      (x): x is Panel => typeof x === 'string' && (PANELS as readonly string[]).includes(x),
    );
    return ids.length ? { area: [...new Set(ids)] } : null;
  }
  if ((r.dir !== 'row' && r.dir !== 'column' && r.dir !== 'col') || !Array.isArray(r.parts))
    return null;
  const parts = (r.parts as Record<string, unknown>[])
    .map((p) => ({ ratio: Number(p.ratio ?? p.r), node: readNode(p.node ?? p.n, depth + 1) }))
    .filter((p): p is { ratio: number; node: Node } => p.node !== null && p.ratio > 0);
  if (!parts.length) return null;
  if (parts.length === 1) return (parts[0] as { node: Node }).node;
  return dedupe({ dir: r.dir === 'row' ? 'row' : 'column', parts });
}

function dedupe(n: Node): Node | null {
  const seen = new Set<Panel>();
  return prune(n, (id) => (seen.has(id) ? false : (seen.add(id), true)));
}
