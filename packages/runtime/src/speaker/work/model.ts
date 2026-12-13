// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { presetTree } from '../logic/presets';
import { type Node, type Panel, prune } from '../logic/tree';
import { animatesNow } from '../logic/motion';
import type { Ui } from '../ui';

/** The promises of a view transition. */
interface ViewTransitionLike {
  readonly ready: Promise<unknown>;
  readonly finished: Promise<unknown>;
  readonly updateCallbackDone: Promise<unknown>;
}

/** The arrangement on the page: the tree, which panels show, and changes with Undo. */
export interface LayoutModel {
  /** The arrangement as saved or changed, before hidden panels are taken out. */
  readonly base: () => Node;
  /** The arrangement as drawn: hidden panels out. */
  readonly shown: () => Node | null;
  readonly visible: (id: Panel) => boolean;
  /** Set a new tree; `id` names the layout it belongs to, `custom` keeps the current one. */
  readonly commit: (tree: Node | null, id: string, msg?: string) => void;
  readonly subscribe: (fn: () => void) => () => void;
  readonly changed: () => void;
}

/** Create the model over the preferences. */
export function createLayoutModel(ui: Ui): LayoutModel {
  const { prefs, toast } = ui;
  const subs = new Set<() => void>();
  const changed = (): void => {
    subs.forEach((f) => {
      f();
    });
  };
  const base = (): Node => prefs.get('tree') ?? presetTree(prefs.get('layoutId'));
  const visible = (id: Panel): boolean =>
    id === 'next' ? prefs.get('nextMode') !== 'off' : !prefs.get('panelsOff').includes(id);
  const put = (tree: Node | null, id: string): void => {
    prefs.set('tree', tree);
    prefs.set('layoutId', id);
  };
  const run = (f: () => void): void => {
    const doc = ui.doc as Document & {
      startViewTransition?: (cb: () => void) => ViewTransitionLike;
    };
    if (animatesNow(ui) && typeof doc.startViewTransition === 'function') {
      // A transition the browser aborts (a hidden tab, a second change) rejects its promises; the
      // change itself has already run, so the rejections carry no news.
      const vt = doc.startViewTransition(f);
      for (const pr of [vt.ready, vt.finished, vt.updateCallbackDone]) pr.catch(() => undefined);
    } else f();
  };
  return {
    base,
    shown: () => prune(base(), visible),
    visible,
    commit: (tree, id, msg) => {
      const old = { tree: prefs.get('tree'), id: prefs.get('layoutId') };
      run(() => {
        put(tree, id === 'custom' ? old.id : id);
        changed();
      });
      if (msg)
        toast(msg, {
          undo: () => {
            put(old.tree, old.id);
            changed();
          },
        });
    },
    subscribe: (fn) => {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    changed,
  };
}
