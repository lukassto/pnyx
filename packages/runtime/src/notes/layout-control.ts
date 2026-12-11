// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { NOTES } from '../config/notes';
import {
  LAYOUT_IDS,
  SPLIT,
  isMode,
  type PANELS,
  PRESETS,
  type Preset,
  keepsPanel,
  nextPreset,
  stepSplit,
} from '../logic/layout';
import type { SettingId } from '../logic/settings';
import type { Ctx } from './ctx';
import { splitThroughTree } from '../logic/layout-tree';
import { grow, mirror } from '../logic/dock';
import { isDocked, readTree, baseTree } from '../logic/layout-model';
import { type DockOps, type LayoutCore, dockOps } from './layout-dock-ops';
import { readLayouts } from '../logic/my-layouts';
import { watchLayout } from './layout-watch';
import { createLayoutApply, type LayoutHooks, SPLIT_ID, RANGE } from './layout-apply';
import { type Saved, resetOps } from './settings-reset';

type Axis = 'x' | 'y';
type Panel = (typeof PANELS)[number];

/** Everything the presenter can do to the arrangement. Each change toasts and offers undo. */
export interface LayoutControl extends DockOps {
  /** Show the arrangement on the page: attributes on the root and the column sizes. */
  apply(id: SettingId | null): void;
  preset(name: Preset): void;
  cycle(): void;
  swap(): void;
  togglePanel(id: Panel): void;
  /** The preview one step narrower or wider, or the next slide shorter or taller. */
  nudge(axis: Axis, dir: 1 | -1, times?: number): void;
  reset(): void;
  /** For a drag: the values before it, a live change, and the toast with undo when it ends. */
  snapshot(): Saved;
  /** Put back the values of a snapshot, for the undo of an action outside this control. */
  restoreSaved(saved: Saved): void;
  setSplit(axis: Axis, percent: number): void;
  endDrag(axis: Axis, before: Saved): void;
  resetSplit(axis: Axis): void;
  /** Hold the split at an end of its range. */
  edge(axis: Axis, end: 'min' | 'max'): void;
}

/** The preview to the other side. A docked tree is mirrored itself; a mode or the columns follow the side. */
function swapSides(ctx: Ctx, core: LayoutCore): void {
  const { t, settings } = ctx;
  const side = settings.get('previewSide') === 'left' ? 'right' : 'left';
  const before = core.snapshot();
  const docked = readTree(settings.get('dock'));
  core.put({
    previewSide: side,
    ...(docked === null ? {} : { dock: JSON.stringify(mirror(docked)) }),
  });
  core.announce(t('toast.side', { side: t(`set.previewSide.${side}`).toLowerCase() }), before);
}

/** One of the three main panels on or off. The last one that is on stays, with a message. */
function togglePanel(ctx: Ctx, core: LayoutCore, id: Panel): void {
  const { t, toast, settings } = ctx;
  const get = (p: SettingId): string => String(settings.get(p));
  const value = get(id) === 'on' ? 'off' : 'on';
  if (!keepsPanel((p) => get(p), id, value)) return void toast.show(t('toast.panelNeeded'));
  const before = core.snapshot();
  core.put({ [id]: value });
  core.announce(
    t(value === 'on' ? 'toast.panelOn' : 'toast.panelOff', { panel: t(`set.${id}`) }),
    before,
  );
}

/** The arrangement of the speaker page: presets, side, panels and the two splits, over the settings. */
export function createLayoutControl(ctx: Ctx, hooks: LayoutHooks): LayoutControl {
  const { t, toast, settings } = ctx;
  const ops = resetOps(settings);
  const get = (id: SettingId): string => settings.get(id) as string;
  const ids = LAYOUT_IDS as readonly SettingId[];
  // A mode brings its own notes size and remembers itself, so undo puts those back too.
  const kept: readonly SettingId[] = [...ids, 'font', 'modeNotesFirst', 'modeMark'];
  const snapshot = (): Saved => Object.fromEntries(kept.map((id) => [id, settings.raw(id)]));
  const announce = (text: string, before: Saved): void =>
    toast.show(
      text,
      { label: t('notes.undo'), run: () => ops.restore(before) },
      NOTES.marks.undoMs,
    );
  const put = (values: Readonly<Record<string, string | null>>): void => {
    for (const [id, raw] of Object.entries(values)) settings.write(id as SettingId, raw, true);
    settings.refresh(null);
  };
  const apply = createLayoutApply(ctx, hooks);
  watchLayout(ctx, apply);
  const splitText = (axis: Axis, n: string | number): string =>
    t(axis === 'x' ? 'toast.split' : 'toast.splitY', { n });
  /** A split value goes through the ratio of the tree, the one place that decides what it means. */
  const inTree = (axis: Axis, percent: number): string =>
    String(splitThroughTree(get, axis, percent));

  const dock = dockOps(ctx, { snapshot, put, announce });
  const nudge: LayoutControl['nudge'] = (axis, dir, times = 1) => {
    // A docked page has no preview column: the part that holds the slide grows or shrinks.
    if (axis === 'x' && isDocked(get))
      return dock.setTree(
        grow(baseTree(get), 'current', 'row', dir * times * SPLIT.step),
        snapshot(),
        t('toast.slideSize'),
      );
    const id = SPLIT_ID[axis];
    const [lo, hi] = RANGE[axis];
    const before = snapshot();
    const value = inTree(axis, stepSplit(Number(get(id)), dir, times, lo, hi));
    put({ [id]: value });
    announce(splitText(axis, value), before);
  };
  const preset: LayoutControl['preset'] = (name) => {
    if (isMode(name)) return dock.mode(name);
    const before = snapshot();
    put({ layout: name, ...PRESETS[name], dock: null });
    announce(t('toast.layout', { name: t(`set.layout.${name}`) }), before);
  };
  return {
    ...dock,
    apply,
    preset,
    nudge,
    cycle: () => preset(nextPreset(get('layout'))),
    swap: () => swapSides(ctx, { snapshot, put, announce }),
    togglePanel: (id) => togglePanel(ctx, { snapshot, put, announce }, id),
    reset: () => {
      const before = snapshot();
      for (const id of ids) settings.write(id, null, true);
      // A layout of my own that is set as default is what Reset gives back.
      const list = readLayouts(get('myLayouts'));
      const mine = list.items.find((i) => i.id === list.default);
      if (mine) put({ dock: JSON.stringify(mine.tree), layout: 'custom' });
      settings.refresh(null);
      announce(t('toast.layoutReset'), before);
    },
    snapshot,
    restoreSaved: (saved) => ops.restore(saved),
    setSplit: (axis, percent) => settings.write(SPLIT_ID[axis], inTree(axis, percent)),
    endDrag: (axis, before) => announce(splitText(axis, get(SPLIT_ID[axis])), before),
    resetSplit: (axis) => {
      const before = snapshot();
      settings.write(SPLIT_ID[axis], null);
      announce(splitText(axis, get(SPLIT_ID[axis])), before);
    },
    edge: (axis, end) => {
      const before = snapshot();
      const value = inTree(axis, RANGE[axis][end === 'min' ? 0 : 1]);
      put({ [SPLIT_ID[axis]]: value });
      announce(splitText(axis, value), before);
    },
  };
}
