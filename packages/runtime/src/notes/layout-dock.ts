// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import { effectiveTree, isDocked } from '../logic/layout-model';
import type { PanelId } from '../logic/layout-tree';
import type { SettingId } from '../logic/settings';
import type { Ctx } from './ctx';
import { bindDockDrag } from './dock-drag';
import { bindDockLines } from './dock-lines';
import { createDockView } from './dock-view';
import { WATCHED } from './layout-apply';
import type { LayoutControl } from './layout-control';
import { sicon } from './speaker-icons';

export interface Dock {
  /** Draw the page from the settings: the docked tree, or the grid of the view. */
  refresh(): void;
  /** Maximise a panel over the page, or give it back when it already is. */
  maximize(panel: PanelId): void;
  /** Give a maximised panel back. True when one was. */
  restore(): boolean;
}

/** The window is wide enough for a docked arrangement; below it the page is one column. */
const WIDE = '(min-width: 1001px)';

/** The panels that bring their own head get a grip there, in the grid and in the dock alike. */
function addGrips(ctx: Ctx): void {
  const { env, t, layout } = ctx;
  const grip = (panel: PanelId): HTMLButtonElement => {
    const name = t(`dock.panel.${panel}`);
    const b = h(
      env.doc,
      'button',
      {
        type: 'button',
        class: 'pnx-grip',
        'data-drag-panel': panel,
        'aria-label': t('dock.move', { panel: name }),
        title: t('dock.grip', { panel: name }),
      },
      sicon(env, 'grip'),
    );
    layout.grips[panel] = b;
    return b;
  };
  layout.slots.caption.prepend(grip('current'));
  layout.panels.next.querySelector('.pnx-label')?.prepend(grip('next'));
  layout.notesPanel.querySelector('.pnx-notes-head')?.prepend(grip('notes'));
  layout.slots.tools.prepend(grip('tools'));
  // The Slides tab is the handle of the slide list while it is a tab of the notes.
  layout.slots.tabs.querySelector('[data-tab="slides"]')?.setAttribute('data-drag-panel', 'slides');
  // The grid's areas are drop targets too, so the first drag can start from the two columns.
  layout.root.querySelector('.pnx-col-main')?.setAttribute('data-pnx-area', 'current tools');
  layout.panels.next.setAttribute('data-pnx-area', 'next');
  layout.notesPanel.setAttribute('data-pnx-area', 'notes slides');
}

/** The docking of the speaker page: drawing, splitters, drag and drop and maximising. */
export function createDock(ctx: Ctx, control: LayoutControl, onPlaced: () => void): Dock {
  const { env, t, toast, layout, settings } = ctx;
  const get = (id: SettingId): string => String(settings.get(id));
  const view = createDockView(ctx, onPlaced);
  addGrips(ctx);
  const wide = (): boolean => env.win.matchMedia?.(WIDE).matches ?? true;
  let docked = false;
  let max: PanelId | null = null;

  const restore = (): boolean => {
    if (max === null) return false;
    max = null;
    layout.root.removeAttribute('data-pnx-max');
    layout.root.querySelectorAll('.is-max').forEach((el) => el.classList.remove('is-max'));
    return true;
  };
  const refresh = (): void => {
    const want = isDocked(get) && layout.root.getAttribute('data-view') !== 'split' && wide();
    restore();
    if (want) {
      view.show(effectiveTree(get));
    } else if (docked) {
      layout.place(layout.root.getAttribute('data-view') === 'split' ? 'split' : 'presenter');
      layout.root.removeAttribute('data-pnx-slides-apart');
      layout.root.removeAttribute('data-pnx-timer-docked');
    }
    docked = want;
    layout.root.toggleAttribute('data-pnx-docked', want);
    layout.grid.hidden = want;
    layout.dock.hidden = !want;
    onPlaced();
  };
  const maximize: Dock['maximize'] = (panel) => {
    if (max === panel) return void restore();
    restore();
    const area = layout.panels[panel].closest<HTMLElement>('[data-pnx-area]');
    if (area === null) return;
    max = panel;
    area.classList.add('is-max');
    layout.root.setAttribute('data-pnx-max', panel);
    toast.show(t('toast.maximized', { panel: t(`dock.panel.${panel}`) }), {
      label: t('dock.restore'),
      run: () => void restore(),
    });
  };
  bindDockDrag(ctx, { move: control.move, maximize });
  bindDockLines(ctx, view, () => effectiveTree(get), control);
  settings.subscribe((id) => {
    if (id === null || WATCHED.has(id)) refresh();
  });
  env.win.matchMedia?.(WIDE).addEventListener?.('change', refresh);
  return { refresh, maximize, restore };
}
