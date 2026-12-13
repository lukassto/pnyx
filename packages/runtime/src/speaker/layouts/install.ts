// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { LayoutFiles } from '../../logic/layout-files';
import type { PrefId } from '../logic/prefs';
import type { Ui } from '../ui';
import type { LayoutModel } from '../work/model';
import { type Lx, saveAsPop } from './acts';
import { type Core, createCore } from './core';
import { canSaveOver, createEdits } from './edit';
import { laySwitcher } from './switcher';
import { PRESETS } from '../logic/presets';
import { type ViewId } from './tabs';
import { createLayoutWindow } from './window';
import { migrateNow } from './migrate';
import { storeOf } from './store';

/** What the layouts need besides the Ui. */
export interface LayoutsDeps {
  /** The layout model of the page, which commits trees. */
  readonly model: LayoutModel;
  /** Commands of the View tab of the Layout window; rows without one are left out. */
  readonly view?: Partial<Record<ViewId, () => void>>;
  /** Repaint the layout chip of the bar, after a save changes what counts as changed. */
  readonly repaint?: () => void;
}

/** What the command palette and the keys reach. */
export interface LayoutsApi {
  readonly isDirty: () => boolean;
  /** Save over the current layout when it is one's own and changed, else open Save as at `anchor`. */
  readonly save: (anchor: Element) => void;
  readonly saveAs: (anchor: Element) => void;
  readonly revert: () => void;
  readonly restorePanels: () => void;
  readonly applyPreset: (id: string) => void;
  /** Flip between the two talk layouts, Notes first and Mark (`S`). */
  readonly flipMode: () => void;
  /** Apply the next built-in layout after the one in use (`A`). */
  readonly nextPreset: () => void;
  readonly swapSides: () => void;
  /** Use the layout files of the dev server from now on, and offer to move browser layouts there. */
  readonly useFiles: (files: LayoutFiles) => void;
  readonly stop: () => void;
}

/** Preferences whose change redraws the switcher state and the window. */
const WATCHED: readonly PrefId[] = [
  'tree',
  'layoutId',
  'dock',
  'pins',
  'recentLay',
  'nextMode',
  'layoutScope',
  'panelsOff',
];
const PIN_KEYS = /^Digit([1-9])$/;

/** The Alt+1 to Alt+9 pins and Shift+Alt+L, before the page keys see them. */
function bindKeys(ui: Ui, core: Core): () => void {
  const onKey = (e: KeyboardEvent): void => {
    if (!e.altKey) return;
    const tag = (e.target as Element | null)?.tagName ?? '';
    const pin = PIN_KEYS.exec(e.code);
    if (pin && !e.shiftKey && tag !== 'INPUT' && tag !== 'TEXTAREA') {
      const k = ui.prefs.get('pins')[Number(pin[1]) - 1];
      if (!k) return;
      e.preventDefault();
      e.stopPropagation();
      core.use(k);
    } else if (e.shiftKey && e.code === 'KeyL') {
      e.preventDefault();
      e.stopPropagation();
      ui.act.openLayouts();
    }
  };
  ui.doc.addEventListener('keydown', onKey, true);
  return () => {
    ui.doc.removeEventListener('keydown', onKey, true);
  };
}

/** Install the layout switcher and the Layout window: sets `ui.act.openLayouts` and `ui.act.layoutSwitcher`. */
export function installLayouts(ui: Ui, deps: LayoutsDeps): LayoutsApi {
  const core = createCore({
    prefs: ui.prefs,
    settings: ui.settings,
    model: deps.model,
    toast: ui.toast,
    t: ui.t,
    now: () => ui.env.clock.now(),
    newId: () => `l${ui.env.randomId()}`,
    project: { id: ui.data.deckId, name: ui.data.title },
    store: storeOf(ui),
  });
  const x: Lx = { ui, core, edits: createEdits(core) };
  const win = createLayoutWindow(x, deps.view ?? {});
  ui.act.openLayouts = () => {
    ui.ovl.open('layout');
  };
  ui.act.layoutSwitcher = (anchor) => {
    laySwitcher(x, anchor);
  };
  const changed = (): void => {
    deps.repaint?.();
    win.refresh();
  };
  const stops = [
    ui.prefs.subscribe((id) => {
      if (id === 'dock') changed();
      else if (WATCHED.includes(id)) win.refresh();
    }),
    ui.settings.subscribe((id) => {
      if (id === 'myLayouts' || id === null) changed();
    }),
    core.store.subscribe(changed),
    bindKeys(ui, core),
  ];
  return {
    isDirty: core.isDirty,
    save: (anchor) => {
      if (canSaveOver(core)) x.edits.saveOver();
      else saveAsPop(x, anchor);
    },
    saveAs: (anchor) => {
      saveAsPop(x, anchor);
    },
    revert: core.revert,
    restorePanels: core.restorePanels,
    applyPreset: core.applyPreset,
    flipMode: () => core.applyPreset(ui.prefs.get('layoutId') === 'mark' ? 'notes-first' : 'mark'),
    nextPreset: () => {
      const ids = Object.keys(PRESETS);
      const at = ids.indexOf(ui.prefs.get('layoutId'));
      core.applyPreset(ids[(at + 1) % ids.length] ?? 'notes-first');
    },
    swapSides: core.swapSides,
    useFiles: (files) => {
      void core.store.attach(files).then((ok) => {
        const n = ok ? core.store.pending().length : 0;
        if (n)
          ui.toast(ui.t('ui.lw.files.pending', { n }), {
            action: { label: ui.t('ui.lw.files.migrate'), run: () => migrateNow(x) },
          });
      });
    },
    stop: () => {
      for (const s of stops) s();
    },
  };
}
