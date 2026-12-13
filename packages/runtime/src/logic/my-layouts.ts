// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { type LayoutTree, parseTree } from './layout-tree';

/** One layout the presenter saved: a name and a tree. */
export interface SavedLayout {
  readonly id: string;
  readonly name: string;
  readonly tree: LayoutTree;
  /** Facts the speaker page keeps with a layout (scope, project, toolbar, dates), checked where it reads them. */
  readonly meta?: Readonly<Record<string, unknown>>;
}

/** The saved layouts, stored as `{ "v": 1, "items": [...], "default": id }` under `pnyx:my-layouts-v1`. */
export interface MyLayouts {
  readonly items: readonly SavedLayout[];
  /** The layout that Reset layout brings back, if one is chosen. */
  readonly default: string | null;
}

export const NO_LAYOUTS: MyLayouts = { items: [], default: null };

/** How many layouts are kept and how long a name may be. */
const MAX_ITEMS = 24;
const MAX_NAME = 40;

const cleanName = (name: unknown): string | null => {
  if (typeof name !== 'string') return null;
  const n = name.trim().slice(0, MAX_NAME);
  return n === '' ? null : n;
};

const isRecord = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);

/** The saved layouts from stored or imported JSON. Entries with a broken tree or name are left out, never the rest. */
export function readLayouts(raw: string): MyLayouts {
  if (raw === '') return NO_LAYOUTS;
  try {
    const v = JSON.parse(raw) as { v?: unknown; items?: unknown; default?: unknown };
    if (v.v !== 1 || !Array.isArray(v.items)) return NO_LAYOUTS;
    const items: SavedLayout[] = [];
    for (const it of v.items as SavedLayout[]) {
      const name = cleanName(it.name);
      const tree = parseTree(it.tree);
      if (name === null || tree === null || typeof it.id !== 'string') continue;
      const meta = isRecord(it.meta) ? { meta: it.meta } : {};
      items.push({ id: it.id, name, tree, ...meta });
    }
    const def =
      typeof v.default === 'string' && items.some((i) => i.id === v.default) ? v.default : null;
    return { items: items.slice(0, MAX_ITEMS), default: def };
  } catch {
    return NO_LAYOUTS;
  }
}

/** The JSON that is stored and exported, with the version of the tree format. */
export const writeLayouts = (l: MyLayouts): string =>
  JSON.stringify({ v: 1, items: l.items, default: l.default });

/** The list with a new layout at the end, under a name that is not taken yet, at most `max` long. */
export function addLayout(
  l: MyLayouts,
  id: string,
  name: string,
  tree: LayoutTree,
  meta?: Readonly<Record<string, unknown>>,
  max = MAX_ITEMS,
): MyLayouts {
  const base = cleanName(name) ?? 'Layout';
  let unique = base;
  for (let n = 2; l.items.some((i) => i.name === unique); n++) unique = `${base} ${n}`;
  const item: SavedLayout = meta ? { id, name: unique, tree, meta } : { id, name: unique, tree };
  return { ...l, items: [...l.items, item].slice(-max) };
}

export const renameLayout = (l: MyLayouts, id: string, name: string): MyLayouts => {
  const n = cleanName(name);
  return n === null
    ? l
    : { ...l, items: l.items.map((i) => (i.id === id ? { ...i, name: n } : i)) };
};

export const removeLayout = (l: MyLayouts, id: string): MyLayouts => ({
  items: l.items.filter((i) => i.id !== id),
  default: l.default === id ? null : l.default,
});

export const setDefaultLayout = (l: MyLayouts, id: string | null): MyLayouts => ({
  ...l,
  default: id !== null && l.items.some((i) => i.id === id) ? id : null,
});

/** The list with the layouts of an imported file added; names already taken get a number. */
export function importLayouts(
  l: MyLayouts,
  raw: string,
  newId: () => string,
): { list: MyLayouts; added: number } {
  const incoming = readLayouts(raw).items;
  let list = l;
  for (const it of incoming) list = addLayout(list, newId(), it.name, it.tree, it.meta);
  return { list, added: incoming.length };
}
