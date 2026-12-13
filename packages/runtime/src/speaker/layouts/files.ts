// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { parseTree } from '../../logic/layout-tree';
import type { FileChange, FileScope, LayoutFileList } from '../../logic/layout-files';
import type { SavedLayout } from '../../logic/my-layouts';
import { fromSaved, readMeta, toSaved } from './adapt';
import { slug } from './logic';

/** Where the file of a saved layout lives. */
export interface FileRef {
  readonly scope: FileScope;
  readonly file: string;
}

/** What the page keeps beside the files: the default layout and when each one was used last. */
export interface FileSide {
  readonly default: string | null;
  readonly used: Readonly<Record<string, number>>;
}

const EXT = '.pnyx';
const MAX_NAME = 40;

/** The facts of the deck the page shows, which project files belong to. */
export interface Project {
  readonly id: string;
  readonly name: string;
}

/** The saved layouts of the files, each with the file it came from. Ids stay unique. */
export function itemsOf(
  list: LayoutFileList,
  project: Project,
  side: FileSide,
): { items: SavedLayout[]; refs: Map<string, FileRef> } {
  const items: SavedLayout[] = [];
  const refs = new Map<string, FileRef>();
  for (const { scope, file, layout } of list.items) {
    const tree = parseTree(layout.tree);
    const name = typeof layout.name === 'string' ? layout.name.trim().slice(0, MAX_NAME) : '';
    if (!tree || !name) continue;
    const own = typeof layout.id === 'string' && layout.id !== '' ? layout.id : '';
    const id = own && !refs.has(own) ? own : `f-${scope}-${file.slice(0, -EXT.length)}`;
    const dir = scope === 'user' ? (list.dirs.user ?? '') : list.dirs.project;
    const meta = {
      scope,
      project: scope === 'project' ? project.id : '',
      projectName: scope === 'project' ? project.name : '',
      dock: layout.dock,
      tags: layout.tags,
      modified: layout.modified,
      used: side.used[id] ?? null,
      speaker: true,
      path: `${dir}${file}`,
    };
    refs.set(id, { scope, file });
    items.push({ id, name, tree, meta });
  }
  return { items, refs };
}

/** The payload of the file of a saved layout, in the order of the `presenter-layout` kind. */
export function payloadOf(item: SavedLayout): Record<string, unknown> {
  const m = readMeta(item.meta);
  // A layout of the earlier page gets its marks panel, as everywhere it is drawn.
  const drawn = m.speaker ? null : fromSaved(item.tree, false);
  const tree = drawn ? (toSaved(drawn) ?? item.tree) : item.tree;
  return {
    name: item.name,
    id: item.id,
    tree,
    ...(m.dock ? { dock: m.dock } : {}),
    ...(m.tags.length ? { tags: m.tags } : {}),
    ...(m.modified ? { modified: Math.round(m.modified) } : {}),
  };
}

/** A file name from a layout name that no file of `taken` has: `talk.pnyx`, then `talk-2.pnyx`. */
export function freeFile(name: string, taken: ReadonlySet<string>): string {
  const base = slug(name).slice(0, MAX_NAME);
  let file = `${base}${EXT}`;
  for (let i = 2; taken.has(file); i++) file = `${base}-${i}${EXT}`;
  return file;
}

const scopeOf = (item: SavedLayout): FileScope => readMeta(item.meta).scope;
const same = (a: SavedLayout, b: SavedLayout): boolean =>
  JSON.stringify(payloadOf(a)) === JSON.stringify(payloadOf(b));

/**
 * The file changes that turn the files of `before` into those of `after`, and where each layout
 * of `after` lives then. A new name renames the file, a new scope writes the file in the other
 * folder and deletes the old one, a new tree or toolbar edge writes the file again. Only the time
 * of use changing writes nothing: it stays in the browser.
 */
export function planChanges(
  before: readonly SavedLayout[],
  after: readonly SavedLayout[],
  refs: ReadonlyMap<string, FileRef>,
): { changes: FileChange[]; refs: Map<string, FileRef> } {
  const next = new Map(refs);
  const changes: FileChange[] = [];
  const keep = new Set(after.map((i) => i.id));
  const taken = (scope: FileScope): Set<string> =>
    new Set([...next.values()].filter((r) => r.scope === scope).map((r) => r.file));
  for (const old of before) {
    const ref = next.get(old.id);
    if (keep.has(old.id) || !ref) continue;
    changes.push({ op: 'delete', ...ref });
    next.delete(old.id);
  }
  const prev = new Map(before.map((i) => [i.id, i]));
  for (const item of after) {
    const was = prev.get(item.id);
    const ref = next.get(item.id);
    const scope = scopeOf(item);
    if (!was || ref?.scope !== scope) {
      const file = freeFile(item.name, taken(scope));
      changes.push({ op: 'write', scope, file, layout: payloadOf(item) });
      if (ref) changes.push({ op: 'delete', ...ref });
      next.set(item.id, { scope, file });
      continue;
    }
    let file = ref.file;
    if (was.name !== item.name) {
      const others = taken(scope);
      others.delete(ref.file);
      file = freeFile(item.name, others);
      if (file !== ref.file) changes.push({ op: 'rename', scope, file: ref.file, to: file });
      next.set(item.id, { scope, file });
    }
    if (!same(was, item))
      changes.push({ op: 'write', scope, file, layout: payloadOf(item), replace: true });
  }
  return { changes, refs: next };
}
