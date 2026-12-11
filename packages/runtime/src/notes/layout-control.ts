// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { NOTES } from '../config/notes';
import {
  LAYOUT_IDS,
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
import { watchLayout } from './layout-watch';
import { createLayoutApply, type LayoutHooks, SPLIT_ID, RANGE } from './layout-apply';
import { type Saved, resetOps } from './settings-reset';

type Axis = 'x' | 'y';
type Panel = (typeof PANELS)[number];

/** Everything the presenter can do to the arrangement. Each change toasts and offers undo. */
export interface LayoutControl {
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
  setSplit(axis: Axis, percent: number): void;
  endDrag(axis: Axis, before: Saved): void;
  resetSplit(axis: Axis): void;
  /** Hold the split at an end of its range. */
  edge(axis: Axis, end: 'min' | 'max'): void;
}

/** The arrangement of the speaker page: presets, side, panels and the two splits, over the settings. */
export function createLayoutControl(ctx: Ctx, hooks: LayoutHooks): LayoutControl {
  const { t, toast, settings } = ctx;
  const ops = resetOps(settings);
  const get = (id: SettingId): string => settings.get(id) as string;
  const ids = LAYOUT_IDS as readonly SettingId[];
  const snapshot = (): Saved => Object.fromEntries(ids.map((id) => [id, settings.raw(id)]));
  const announce = (text: string, before: Saved): void =>
    toast.show(
      text,
      { label: t('notes.undo'), run: () => ops.restore(before) },
      NOTES.marks.undoMs,
    );
  const put = (values: Readonly<Record<string, string>>): void => {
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

  const nudge: LayoutControl['nudge'] = (axis, dir, times = 1) => {
    const id = SPLIT_ID[axis];
    const [lo, hi] = RANGE[axis];
    const before = snapshot();
    const value = inTree(axis, stepSplit(Number(get(id)), dir, times, lo, hi));
    put({ [id]: value });
    announce(splitText(axis, value), before);
  };
  const preset: LayoutControl['preset'] = (name) => {
    const before = snapshot();
    put({ layout: name, ...PRESETS[name] });
    announce(t('toast.layout', { name: t(`set.layout.${name}`) }), before);
  };
  return {
    apply,
    preset,
    nudge,
    cycle: () => preset(nextPreset(get('layout'))),
    swap: () => {
      const side = get('previewSide') === 'left' ? 'right' : 'left';
      const before = snapshot();
      put({ previewSide: side });
      announce(t('toast.side', { side: t(`set.previewSide.${side}`).toLowerCase() }), before);
    },
    togglePanel: (id) => {
      const value = get(id) === 'on' ? 'off' : 'on';
      if (!keepsPanel((p) => get(p), id, value)) return void toast.show(t('toast.panelNeeded'));
      const before = snapshot();
      put({ [id]: value });
      announce(
        t(value === 'on' ? 'toast.panelOn' : 'toast.panelOff', { panel: t(`set.${id}`) }),
        before,
      );
    },
    reset: () => {
      const before = snapshot();
      for (const id of ids) settings.write(id, null, true);
      settings.refresh(null);
      announce(t('toast.layoutReset'), before);
    },
    snapshot,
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
