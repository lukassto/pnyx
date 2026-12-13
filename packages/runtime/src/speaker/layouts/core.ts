// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import {
  ENV_SPEAKER_PREFS_DOCK,
  ENV_SPEAKER_PREFS_LAYOUT_ID,
  ENV_SPEAKER_PREFS_RECENT_LAYOUTS,
} from '../../config/generated';
import type { Translate } from '../../dom/data';
import type { MyLayouts } from '../../logic/my-layouts';
import type { Settings } from '../../logic/settings';
import type { ShowToast } from '../kit/toast';
import type { PrefStore } from '../logic/prefs-store';
import { PANELS, type Node, type Panel, mirror, panelsIn, prune } from '../logic/tree';
import type { LayoutModel } from '../work/model';
import {
  type Entry,
  type Scope,
  dirtyOf,
  entriesOf,
  filePath,
  keyOf,
  noteRecent,
  slug,
} from './logic';
import { type LayoutStore, createLayoutStore } from './store';

/** What the layouts need from the page, kept small so tests can build it. */
export interface CorePorts {
  readonly prefs: PrefStore;
  readonly settings: Pick<Settings, 'get' | 'set' | 'subscribe'>;
  readonly model: Pick<LayoutModel, 'base' | 'commit'>;
  readonly toast: ShowToast;
  readonly t: Translate;
  readonly now: () => number;
  readonly newId: () => string;
  /** The deck the page shows: project layouts belong to it. */
  readonly project: { readonly id: string; readonly name: string };
  /** Where the saved layouts live. Absent: the browser storage of `settings`. */
  readonly store?: LayoutStore;
}

/** Reading the layouts and moving between them. */
export interface Core {
  readonly p: CorePorts;
  readonly store: LayoutStore;
  readonly list: () => MyLayouts;
  /** The file a layout of a scope is written to, as shown to the presenter. */
  readonly pathFor: (scope: Scope, name: string) => string;
  readonly write: (l: MyLayouts) => void;
  readonly entries: () => Entry[];
  readonly entry: (key: string) => Entry | undefined;
  /** The layout the page names, or null when it was deleted or belongs to another project. */
  readonly base: () => Entry | null;
  readonly isDirty: () => boolean;
  readonly nameOf: (e: Entry) => string;
  readonly descOf: (e: Entry) => string;
  readonly name: () => string;
  readonly use: (key: string) => void;
  readonly applyPreset: (id: string) => void;
  readonly revert: () => void;
  readonly reset: () => void;
  readonly restorePanels: () => void;
  readonly showPanel: (id: Panel, on: boolean) => void;
  readonly swapSides: () => void;
}

/** The main panels: one of them always stays on. */
const MAIN: readonly Panel[] = ['current', 'notes', 'next'];
const RESTORE_SHARE = 80;
const SHOW_SHARE = 20;

/** Create the layouts core over the page's preferences, settings and layout model. */
// eslint-disable-next-line max-lines-per-function -- the commands share the ports and read each other.
export function createCore(p: CorePorts): Core {
  const { prefs, settings, model, toast, t } = p;
  const store =
    p.store ?? createLayoutStore({ settings, project: p.project, failed: () => undefined });
  const list = (): MyLayouts => store.list();
  const write = (l: MyLayouts): void => {
    store.write(l);
  };
  const entries = (): Entry[] => entriesOf(list(), p.project.id);
  const entry = (key: string): Entry | undefined => entries().find((e) => e.key === key);
  const base = (): Entry | null => {
    const e = entry(keyOf(prefs.get('layoutId')));
    return e && e.scope !== 'other' ? e : null;
  };
  const nameOf = (e: Entry): string => e.name ?? t(`ui.preset.${e.id}.name`);
  const descOf = (e: Entry): string => (e.kind === 'preset' ? t(`ui.preset.${e.id}.desc`) : '');
  const note = (key: string): void => {
    prefs.set(
      'recentLay',
      noteRecent(prefs.get('recentLay'), key, ENV_SPEAKER_PREFS_RECENT_LAYOUTS),
    );
  };
  const touch = (id: string): void => {
    const l = list();
    write({
      ...l,
      items: l.items.map((i) => (i.id === id ? { ...i, meta: { ...i.meta, used: p.now() } } : i)),
    });
  };
  const applyPreset = (id: string): void => {
    model.commit(null, id, t('ui.lw.applied', { name: t(`ui.preset.${id}.name`) }));
  };
  const use = (key: string): void => {
    const e = entry(key);
    if (!e) return;
    note(key);
    if (e.kind === 'preset') return applyPreset(e.id);
    touch(e.id);
    prefs.set('dock', e.dock ?? ENV_SPEAKER_PREFS_DOCK);
    model.commit(e.tree, key, t('ui.lw.applied', { name: nameOf(e) }));
    if (e.miss.length) toast(t('ui.lw.missToast', { name: nameOf(e), list: e.miss.join(', ') }));
  };
  const reset = (): void => {
    const d = entries().find((e) => e.def && e.scope !== 'other');
    prefs.set('minimised', []);
    prefs.set('rail', []);
    if (d) return use(d.key);
    prefs.set('dock', ENV_SPEAKER_PREFS_DOCK);
    model.commit(null, ENV_SPEAKER_PREFS_LAYOUT_ID, t('ui.lw.reset'));
  };
  const revert = (): void => {
    const b = base();
    if (!b) return reset();
    const old = { tree: prefs.get('tree'), id: prefs.get('layoutId'), dock: prefs.get('dock') };
    if (b.dock !== null) prefs.set('dock', b.dock);
    model.commit(b.kind === 'mine' ? b.tree : null, old.id);
    toast(t('ui.lw.reverted', { name: nameOf(b) }), {
      undo: () => {
        prefs.set('dock', old.dock);
        model.commit(old.tree, old.id);
      },
    });
  };
  const restorePanels = (): void => {
    const tree = model.base();
    const have = new Set(panelsIn(tree));
    const miss = PANELS.filter((x) => !have.has(x));
    const next: Node = miss.length
      ? {
          dir: 'column',
          parts: [
            { ratio: RESTORE_SHARE, node: tree },
            { ratio: 100 - RESTORE_SHARE, node: { area: miss } },
          ],
        }
      : tree;
    prefs.set('minimised', []);
    prefs.set('panelsOff', []);
    model.commit(next, prefs.get('tree') ? 'custom' : prefs.get('layoutId'), t('ui.lw.restored'));
  };
  const panelName = (id: Panel): string => t(`ui.panel.${id}`);
  const showPanel = (id: Panel, on: boolean): void => {
    if (id === 'next') return void prefs.set('nextMode', on ? 'single' : 'off');
    const tree = model.base();
    const has = panelsIn(tree).includes(id);
    if (on && !has)
      return model.commit(withPanel(tree, id), 'custom', t('ui.lw.shown', { name: panelName(id) }));
    if (on || !has) return;
    const visible = (x: Panel): boolean => x !== 'next' || prefs.get('nextMode') !== 'off';
    const rest = panelsIn(tree).filter((x) => x !== id && visible(x) && MAIN.includes(x));
    if (!rest.length) return void toast(t('ui.lw.keepOne'));
    model.commit(
      prune(tree, (x) => x !== id),
      'custom',
      t('ui.lw.hidden', { name: panelName(id) }),
    );
  };
  return {
    p,
    store,
    list,
    pathFor: (scope, name) => {
      const dir = scope === 'user' || scope === 'project' ? store.dir(scope) : null;
      return dir === null ? filePath(scope, name) : `${dir}${slug(name)}.pnyx`;
    },
    write,
    entries,
    entry,
    base,
    isDirty: () => dirtyOf(base(), model.base(), prefs.get('dock')),
    nameOf,
    descOf,
    name: () => {
      const b = base();
      return b ? nameOf(b) : t('ui.lw.unsaved');
    },
    use,
    applyPreset,
    revert,
    reset,
    restorePanels,
    showPanel,
    swapSides: () => {
      model.commit(mirror(model.base()), 'custom', t('ui.lw.swapped'));
    },
  };
}

/** The tree with a panel added: as a tab next to the notes, else in a strip under everything. */
function withPanel(tree: Node, id: Panel): Node {
  const put = (n: Node): Node =>
    'area' in n
      ? n.area.includes('notes')
        ? { area: [...n.area, id] }
        : n
      : { dir: n.dir, parts: n.parts.map((x) => ({ ratio: x.ratio, node: put(x.node) })) };
  const nt = put(tree);
  if (panelsIn(nt).includes(id)) return nt;
  return {
    dir: 'column',
    parts: [
      { ratio: 100 - SHOW_SHARE, node: tree },
      { ratio: SHOW_SHARE, node: { area: [id] } },
    ],
  };
}
