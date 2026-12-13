// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Translate } from '../dom/data';
import type { Env } from '../dom/env';
import type { Session } from '../logic/session-types';
import type { Settings } from '../logic/settings';
import type { TbData } from '../types';
import type { Kit } from './kit/host';
import type { Overlays } from './kit/overlay';
import type { Pops } from './kit/pop';
import type { Tips } from './kit/tip';
import type { ShowToast } from './kit/toast';
import type { RecentPort } from './kit/cpick';
import type { PrefId, Prefs } from './logic/prefs';
import type { PrefStore } from './logic/prefs-store';
import type { Talk } from './talk';

/** Change a preference, with a toast that offers Undo when `msg` is given. */
export type SetPref = <K extends PrefId>(id: K, v: Prefs[K], msg?: string) => void;

/** Commands that live in one module and are called from many: dialogs, popovers and the bar. */
export interface Actions {
  openSettings: (tab?: string) => void;
  openLayouts: () => void;
  layoutSwitcher: (anchor: Element) => void;
  openPalette: () => void;
  openHelp: () => void;
  openOverview: () => void;
  arrange: (on: boolean) => void;
  render: () => void;
}

/** What every speaker page module needs, passed once. */
export interface Ui {
  readonly env: Env;
  readonly doc: Document;
  readonly data: TbData;
  readonly t: Translate;
  readonly kit: Kit;
  readonly pops: Pops;
  readonly tips: Tips;
  readonly toast: ShowToast;
  readonly ovl: Overlays;
  readonly prefs: PrefStore;
  readonly settings: Settings;
  readonly session: Session;
  readonly talk: Talk;
  readonly recent: RecentPort;
  readonly set: SetPref;
  /** Filled by the modules as they are built. */
  readonly act: Actions;
}

/** The `set` of a preference store: a change with an Undo toast. */
export function prefSetter(prefs: PrefStore, toast: ShowToast): SetPref {
  const set: SetPref = (id, v, msg) => {
    const old = prefs.set(id, v);
    if (old === undefined || msg === undefined) return;
    toast(msg, {
      undo: () => {
        prefs.set(id, old);
      },
    });
  };
  return set;
}

/** Actions that do nothing until their module replaces them. */
export function emptyActions(): Actions {
  const nothing = (): void => undefined;
  return {
    openSettings: nothing,
    openLayouts: nothing,
    layoutSwitcher: nothing,
    openPalette: nothing,
    openHelp: nothing,
    openOverview: nothing,
    arrange: nothing,
    render: nothing,
  };
}
