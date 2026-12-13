// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ENV_SPEAKER_FOLDERS_PROJECT, ENV_SPEAKER_FOLDERS_USER } from '../../config/generated';
import type { MyLayouts, SavedLayout } from '../../logic/my-layouts';
import { PRESETS } from '../logic/presets';
import { type Node, isSplit } from '../logic/tree';
import { type Dock, type LayoutMeta, fromSaved, missingPanels, readMeta } from './adapt';

/** Where a layout lives, as the cards and the switcher show it. */
export type Scope = 'preset' | 'user' | 'project' | 'other';

/** A layout the switcher and the window list: a built-in one or a saved one. */
export interface Entry {
  /** `p:<preset id>` or `my:<saved id>`, as pins and the recent list store it. */
  readonly key: string;
  readonly kind: 'preset' | 'mine';
  readonly id: string;
  readonly tree: Node;
  readonly scope: Scope;
  readonly dock: Dock | null;
  readonly tags: readonly string[];
  /** Panels the layout names that this page does not have; they are skipped when it is applied. */
  readonly miss: readonly string[];
  /** The saved layout and its facts; absent for built-in ones. */
  readonly item?: SavedLayout;
  readonly meta?: LayoutMeta;
  readonly name?: string;
  readonly def: boolean;
}

/** The key of the layout in use, from the `layoutId` preference. */
export const keyOf = (layoutId: string): string =>
  layoutId.startsWith('my:') ? layoutId : `p:${layoutId}`;

/** The scope of a saved layout as seen from one project. */
const scopeIn = (m: LayoutMeta, project: string): Scope =>
  m.scope === 'user' ? 'user' : m.project === project ? 'project' : 'other';

/** Every layout: the built-in ones in their order, then the saved ones whose tree this page can draw. */
export function entriesOf(list: MyLayouts, project: string): Entry[] {
  const presets: Entry[] = Object.entries(PRESETS).map(([id, tree]) => ({
    key: `p:${id}`,
    kind: 'preset',
    id,
    tree,
    scope: 'preset',
    dock: null,
    tags: [],
    miss: [],
    def: false,
  }));
  const mine: Entry[] = [];
  for (const item of list.items) {
    const meta = readMeta(item.meta);
    const tree = fromSaved(item.tree, meta.speaker);
    if (!tree) continue;
    mine.push({
      key: `my:${item.id}`,
      kind: 'mine',
      id: item.id,
      tree,
      scope: scopeIn(meta, project),
      dock: meta.dock ?? 'bottom',
      tags: meta.tags,
      miss: missingPanels(item.tree),
      item,
      meta,
      name: item.name,
      def: list.default === item.id,
    });
  }
  return [...presets, ...mine];
}

/** Ratios closer than this count as the same, so a saved and read back tree is not a change. */
const RATIO_SLACK = 0.05;

/** Whether two trees draw the same arrangement. */
export function sameTree(a: Node, b: Node): boolean {
  if (isSplit(a) !== isSplit(b)) return false;
  if (!isSplit(a) || !isSplit(b))
    return !isSplit(a) && !isSplit(b) && a.area.join('+') === b.area.join('+');
  if (a.dir !== b.dir || a.parts.length !== b.parts.length) return false;
  return a.parts.every((p, i) => {
    const q = b.parts[i]!;
    return Math.abs(p.ratio - q.ratio) < RATIO_SLACK && sameTree(p.node, q.node);
  });
}

/** Whether the page differs from the layout it names: another tree, or another toolbar edge. */
export const dirtyOf = (base: Entry | null, tree: Node, dock: Dock): boolean =>
  !base || !sameTree(tree, base.tree) || (base.dock !== null && base.dock !== dock);

/** The recent list with `key` in front, each key once, at most `max` long. */
export const noteRecent = (recent: readonly string[], key: string, max: number): string[] =>
  [key, ...recent.filter((k) => k !== key)].slice(0, max);

/** A name no saved layout has yet, ignoring case: `name`, then `name 2`, `name 3` and on. */
export function uniqueName(taken: readonly string[], wanted: string, fallback: string): string {
  const base = wanted.trim() || fallback;
  const lower = new Set(taken.map((n) => n.toLowerCase()));
  let n = base;
  for (let i = 2; lower.has(n.toLowerCase()); i++) n = `${base} ${i}`;
  return n;
}

/** A file name from a layout name. */
export const slug = (name: string): string =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'layout';

/** The file a layout of a scope is written to, as shown to the presenter. */
export function filePath(scope: Scope, name: string, projectName = ''): string {
  const dir =
    scope === 'user'
      ? ENV_SPEAKER_FOLDERS_USER
      : scope === 'other'
        ? `../${slug(projectName)}/${ENV_SPEAKER_FOLDERS_PROJECT.replace(/^\.\//, '')}`
        : ENV_SPEAKER_FOLDERS_PROJECT;
  return `${dir}${slug(name)}.pnyx`;
}

const DAY_MS = 86_400_000;

/** How long ago a layout was used: never, today, yesterday or a number of days. */
export function usedAgo(
  used: number | null,
  now: number,
): { readonly k: 'never' | 'today' | 'yesterday' | 'days'; readonly n: number } {
  if (!used) return { k: 'never', n: 0 };
  const d = (now - used) / DAY_MS;
  return d < 1
    ? { k: 'today', n: 0 }
    : d < 2
      ? { k: 'yesterday', n: 1 }
      : { k: 'days', n: Math.floor(d) };
}

/** The date part of a time, `YYYY-MM-DD`. */
export const ymd = (t: number): string => new Date(t).toISOString().slice(0, 10);
