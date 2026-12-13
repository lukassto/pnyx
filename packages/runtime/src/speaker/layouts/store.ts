// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { FileChange, FileScope, LayoutFiles } from '../../logic/layout-files';
import {
  type MyLayouts,
  NO_LAYOUTS,
  type SavedLayout,
  readLayouts,
  writeLayouts,
} from '../../logic/my-layouts';
import type { Settings } from '../../logic/settings';
import type { Ui } from '../ui';
import { readMeta } from './adapt';
import {
  type FileRef,
  type FileSide,
  type Project,
  itemsOf,
  payloadOf,
  planChanges,
  freeFile,
} from './files';

/** How many layouts the browser keeps. Files have no such cap. */
const BROWSER_CAP = 24;
const FILES_CAP = 200;

/**
 * The saved layouts, from the browser storage or, once the dev server offers them, from the
 * layout files. Reads stay synchronous: the files are read once and kept, and each change is
 * applied at once and written behind, one request after the other.
 */
export interface LayoutStore {
  readonly list: () => MyLayouts;
  readonly write: (l: MyLayouts) => void;
  readonly mode: () => 'browser' | 'files';
  /** How many layouts the list may hold. */
  readonly cap: () => number;
  /** The folder of a scope as the server shows it, or null in the browser. */
  readonly dir: (scope: FileScope) => string | null;
  /** Layouts kept in the browser that belong in a file: the user's and this project's. */
  readonly pending: () => SavedLayout[];
  /** Read the files and use them from now on. Resolves false when the server did not answer. */
  readonly attach: (files: LayoutFiles) => Promise<boolean>;
  /** Write every pending layout to a file; those written leave the browser storage. */
  readonly migrate: () => Promise<{ saved: number; failed: number }>;
  readonly subscribe: (fn: () => void) => () => void;
}

/** What the store needs from the page. */
export interface StorePorts {
  readonly settings: Pick<Settings, 'get' | 'set'>;
  readonly project: Project;
  /** Told when a file change failed; the list is read again from disk afterwards. */
  readonly failed: (kind: string) => void;
}

const readSide = (raw: string): FileSide => {
  try {
    const v = JSON.parse(raw) as { default?: unknown; used?: unknown };
    const used: Record<string, number> = {};
    if (typeof v.used === 'object' && v.used !== null)
      for (const [k, n] of Object.entries(v.used)) if (typeof n === 'number') used[k] = n;
    return { default: typeof v.default === 'string' ? v.default : null, used };
  } catch {
    return { default: null, used: {} };
  }
};

/** Create the store over the browser settings; `attach` switches it to the files. */
// eslint-disable-next-line max-lines-per-function -- the store keeps the files, the queue and the listeners in one closure.
export function createLayoutStore(p: StorePorts): LayoutStore {
  const { settings, project } = p;
  let files: LayoutFiles | null = null;
  let state: MyLayouts = NO_LAYOUTS;
  let refs = new Map<string, FileRef>();
  let dirs: { user: string | null; project: string } = { user: null, project: '' };
  let queue: Promise<void> = Promise.resolve();
  const fns = new Set<() => void>();
  const emit = (): void => {
    for (const fn of fns) fn();
  };
  const browser = (): MyLayouts => readLayouts(settings.get('myLayouts'));
  /** The item with the path of its file, as the cards show it. */
  const withPath = (i: SavedLayout): SavedLayout => {
    const ref = refs.get(i.id);
    if (!ref) return i;
    const dir = (ref.scope === 'user' ? dirs.user : dirs.project) ?? '';
    return { ...i, meta: { ...i.meta, path: `${dir}${ref.file}` } };
  };
  const saveSide = (l: MyLayouts): void => {
    const used: Record<string, number> = {};
    for (const i of l.items) {
      const u = readMeta(i.meta).used;
      if (u) used[i.id] = u;
    }
    settings.set('layoutFiles', JSON.stringify({ default: l.default, used }));
  };
  const load = async (): Promise<boolean> => {
    const list = files ? await files.list() : null;
    if (!list) return false;
    const side = readSide(settings.get('layoutFiles'));
    const read = itemsOf(list, project, side);
    refs = read.refs;
    dirs = list.dirs;
    const def = side.default !== null && refs.has(side.default) ? side.default : null;
    state = { items: read.items, default: def };
    emit();
    return true;
  };
  const run = (changes: readonly FileChange[]): void => {
    queue = queue.then(async () => {
      for (const c of changes) {
        const done = await files?.change(c);
        if (done && !done.ok) {
          p.failed(done.kind);
          await load();
          return;
        }
      }
    });
  };
  const inFile = (i: SavedLayout): boolean => {
    const m = readMeta(i.meta);
    return m.scope === 'user' || m.project === project.id;
  };
  const pending = (): SavedLayout[] =>
    files ? browser().items.filter((i) => inFile(i) && !refs.has(i.id)) : [];
  const migrate = async (): Promise<{ saved: number; failed: number }> => {
    if (!files) return { saved: 0, failed: 0 };
    await queue;
    const moved = new Set<string>();
    for (const item of pending()) {
      const scope = readMeta(item.meta).scope;
      const taken = new Set([...refs.values()].filter((r) => r.scope === scope).map((r) => r.file));
      const file = freeFile(item.name, taken);
      const done = await files.change({ op: 'write', scope, file, layout: payloadOf(item) });
      if (!done.ok) continue;
      refs.set(item.id, { scope, file });
      moved.add(item.id);
    }
    const local = browser();
    const failed = pending().length;
    if (moved.size) {
      if (state.default === null && local.default !== null && moved.has(local.default))
        saveSide({ ...state, default: local.default });
      settings.set(
        'myLayouts',
        writeLayouts({
          items: local.items.filter((i) => !moved.has(i.id)),
          default: local.default !== null && moved.has(local.default) ? null : local.default,
        }),
      );
      await load();
    }
    return { saved: moved.size, failed };
  };
  return {
    list: () => (files ? state : browser()),
    write: (l) => {
      if (!files) return void settings.set('myLayouts', writeLayouts(l));
      const plan = planChanges(state.items, l.items, refs);
      refs = plan.refs;
      state = { ...l, items: l.items.map(withPath) };
      saveSide(l);
      emit();
      if (plan.changes.length) run(plan.changes);
    },
    mode: () => (files ? 'files' : 'browser'),
    cap: () => (files ? FILES_CAP : BROWSER_CAP),
    dir: (scope) => (files ? (scope === 'user' ? dirs.user : dirs.project) : null),
    pending,
    attach: async (f) => {
      files = f;
      const ok = await load();
      if (!ok) files = null;
      emit();
      return ok;
    },
    migrate,
    subscribe: (fn) => {
      fns.add(fn);
      return () => fns.delete(fn);
    },
  };
}

const stores = new WeakMap<Ui, LayoutStore>();

/** The one store of a page, shared by the bar chip and the Layout window. */
export function storeOf(ui: Ui): LayoutStore {
  const have = stores.get(ui);
  if (have) return have;
  const made = createLayoutStore({
    settings: ui.settings,
    project: { id: ui.data.deckId, name: ui.data.title },
    failed: () => ui.toast(ui.t('ui.lw.files.failed')),
  });
  stores.set(ui, made);
  return made;
}
