// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ENV_SPEAKER_PREFS_RECENT_LAYOUTS } from '../../config/generated';
import {
  type MyLayouts,
  type SavedLayout,
  addLayout,
  removeLayout,
  renameLayout,
  setDefaultLayout,
} from '../../logic/my-layouts';
import { type LayoutMeta, type SavedScope, readMeta, toSaved, writeMeta } from './adapt';
import type { Core } from './core';
import { type Entry, noteRecent, slug, uniqueName } from './logic';

/** Saving, renaming, copying and deleting layouts; each change offers Undo. */
export interface Edits {
  readonly saveOver: () => void;
  readonly saveNew: (name: string, scope: SavedScope) => void;
  readonly rename: (e: Entry, name: string) => void;
  readonly remove: (e: Entry) => void;
  /** A copy in a scope; `suffix` adds ` copy` to the name. */
  readonly copy: (e: Entry, scope: SavedScope, suffix: boolean) => void;
  readonly move: (e: Entry) => void;
  readonly toggleDefault: (e: Entry) => void;
  readonly togglePin: (key: string) => void;
  readonly movePin: (key: string, to: number) => void;
}

const mapItem = (l: MyLayouts, id: string, f: (i: SavedLayout) => SavedLayout): MyLayouts => ({
  ...l,
  items: l.items.map((i) => (i.id === id ? f(i) : i)),
});

/** Create the edits over the core. */
// eslint-disable-next-line max-lines-per-function -- the edits share the core and the undo helper.
export function createEdits(c: Core): Edits {
  const { prefs, toast, t, now, newId, project } = c.p;
  /** Write a new list and offer Undo back to the one before. */
  const change = (next: MyLayouts, msg: string, after?: () => void): void => {
    const was = c.list();
    c.write(next);
    toast(msg, {
      undo: () => {
        c.write(was);
        after?.();
      },
    });
  };
  const metaOf = (scope: SavedScope, base?: LayoutMeta): Record<string, unknown> =>
    writeMeta({
      ...(base ?? readMeta(undefined)),
      scope,
      project: scope === 'project' ? project.id : '',
      projectName: scope === 'project' ? project.name : '',
      modified: now(),
    });
  const failed = (): void => {
    toast(t('ui.lw.saveFailed'));
  };
  const saveOver = (): void => {
    const b = c.base();
    if (b?.kind !== 'mine' || !b.meta) return;
    const tree = toSaved(c.p.model.base());
    if (!tree) return failed();
    const meta = { ...metaOf(b.meta.scope, b.meta), dock: prefs.get('dock') };
    change(
      mapItem(c.list(), b.id, (i) => ({ ...i, tree, meta })),
      t('ui.lw.saved', { name: c.nameOf(b) }),
    );
  };
  const saveNew = (name: string, scope: SavedScope): void => {
    const tree = toSaved(c.p.model.base());
    if (!tree) return failed();
    const l = c.list();
    const n = uniqueName(
      l.items.map((i) => i.name),
      name,
      t('ui.lw.myLayout'),
    );
    const id = newId();
    const meta = { ...metaOf(scope), dock: prefs.get('dock'), used: now() };
    const was = { id: prefs.get('layoutId'), recent: prefs.get('recentLay') };
    const key = `my:${id}`;
    change(addLayout(l, id, n, tree, meta, c.store.cap()), t('ui.lw.savedAs', { name: n }), () => {
      prefs.set('layoutId', was.id);
      prefs.set('recentLay', was.recent);
    });
    prefs.set('layoutId', key);
    prefs.set('recentLay', noteRecent(was.recent, key, ENV_SPEAKER_PREFS_RECENT_LAYOUTS));
  };
  const rename = (e: Entry, name: string): void => {
    const v = name.trim();
    if (!v || v === e.name) return;
    const l = c.list();
    change(
      mapItem(renameLayout(l, e.id, v), e.id, (i) => ({
        ...i,
        meta: { ...i.meta, modified: now() },
      })),
      t('ui.lw.renamed', { name: v }),
    );
  };
  const remove = (e: Entry): void => {
    const pins = prefs.get('pins');
    prefs.set(
      'pins',
      pins.filter((k) => k !== e.key),
    );
    change(removeLayout(c.list(), e.id), t('ui.lw.deleted', { name: c.nameOf(e) }), () => {
      prefs.set('pins', pins);
    });
  };
  const copy = (e: Entry, scope: SavedScope, suffix: boolean): void => {
    const tree = toSaved(e.tree);
    if (!tree) return failed();
    const base = e.name ?? c.nameOf(e);
    const name = suffix || e.kind === 'preset' ? t('ui.lw.copyName', { name: base }) : base;
    const meta = { ...metaOf(scope, e.meta), dock: e.dock ?? prefs.get('dock'), used: null };
    const next = addLayout(c.list(), newId(), name, tree, meta, c.store.cap());
    const made = next.items.at(-1)?.name ?? name;
    const msg =
      e.kind === 'preset'
        ? t('ui.lw.copiedPreset', { name: made })
        : suffix
          ? t('ui.lw.created', { name: made })
          : t(scope === 'project' ? 'ui.lw.copiedProject' : 'ui.lw.copiedMine', { name: made });
    change(next, msg);
  };
  const move = (e: Entry): void => {
    if (!e.meta) return;
    const scope: SavedScope = e.meta.scope === 'user' ? 'project' : 'user';
    const meta = metaOf(scope, e.meta);
    c.write(mapItem(c.list(), e.id, (i) => ({ ...i, meta })));
    toast(t(scope === 'project' ? 'ui.lw.movedProject' : 'ui.lw.movedMine', { name: c.nameOf(e) }));
  };
  const toggleDefault = (e: Entry): void => {
    const on = !e.def;
    c.write(setDefaultLayout(c.list(), on ? e.id : null));
    toast(on ? t('ui.lw.defaultOn', { name: c.nameOf(e) }) : t('ui.lw.defaultOff'));
  };
  const togglePin = (key: string): void => {
    const pins = prefs.get('pins');
    prefs.set('pins', pins.includes(key) ? pins.filter((x) => x !== key) : [...pins, key]);
  };
  const movePin = (key: string, to: number): void => {
    const ks = prefs.get('pins').filter((x) => x !== key);
    ks.splice(to, 0, key);
    prefs.set('pins', ks);
  };
  return { saveOver, saveNew, rename, remove, copy, move, toggleDefault, togglePin, movePin };
}

/** What the current layout says about itself, for the switcher and the window. */
export interface CurState {
  readonly mine: boolean;
  readonly saved: boolean;
  readonly dirty: boolean;
  readonly name: string;
  readonly msg: string;
}

/** The state of the current layout and the sentence that explains it. */
export function curState(c: Core): CurState {
  const { t } = c.p;
  const b = c.base();
  const dirty = c.isDirty();
  const name = b ? c.nameOf(b) : t('ui.lw.unsaved');
  const mine = b?.kind === 'mine';
  let msg: string;
  if (!b) msg = t('ui.lw.st.notSaved');
  else if (!dirty)
    msg = !mine
      ? t('ui.lw.st.presetClean')
      : t(b.scope === 'project' ? 'ui.lw.st.savedProject' : 'ui.lw.st.savedUser');
  else if (!mine) msg = t('ui.lw.st.presetDirty', { name });
  else msg = t('ui.lw.st.mineDirty', { file: `${slug(name)}.pnyx` });
  return { mine, saved: b !== null, dirty, name, msg };
}

/** Save over the current layout when it is one's own and changed; the caller opens Save as otherwise. */
export const canSaveOver = (c: Core): boolean => c.isDirty() && c.base()?.kind === 'mine';
