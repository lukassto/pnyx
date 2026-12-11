// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { setVar } from '../dom/h';
import { LAYOUT_IDS, SPLIT } from '../logic/layout';
import { drawn, treeOf, treeValues } from '../logic/layout-tree';
import type { SettingId } from '../logic/settings';
import type { Tab } from '../logic/view';
import type { Ctx } from './ctx';
import type { DrawState } from './draw';

/** What showing an arrangement may have to change elsewhere on the page. */
export interface LayoutHooks {
  readonly draw: DrawState;
  leaveTool(): void;
  tab(): Tab;
  showNotesTab(): void;
}

export const SPLIT_ID = { x: 'splitX', y: 'splitY' } as const;
export const RANGE = { x: [SPLIT.xMin, SPLIT.xMax], y: [SPLIT.yMin, SPLIT.yMax] } as const;
/** The ids whose change concerns the arrangement. */
export const WATCHED = new Set<string>(LAYOUT_IDS);
const DEFAULT = { x: '65', y: '35' } as const;

/** The function that puts the arrangement on the page: attributes, column sizes and what a hidden panel needs. */
export function createLayoutApply(ctx: Ctx, hooks: LayoutHooks): (id: SettingId | null) => void {
  const { env, t, toast, settings, layout } = ctx;
  const get = (id: SettingId): string => settings.get(id) as string;
  const read = () => drawn(treeOf(treeValues(get)));
  const setVars = (d: ReturnType<typeof read>): void => {
    const set = (name: string, value: string | null): void => {
      if (value === null) layout.root.style.removeProperty(name);
      else setVar(layout.root, name, value);
    };
    const x = d.splitX;
    const y = d.splitY;
    // The default leaves the columns to the stylesheet, so an untouched page looks as it always did.
    const xSet = x !== null && String(x) !== DEFAULT.x;
    const ySet = y !== null && String(y) !== DEFAULT.y;
    set('--pnx-fr-main', xSet ? `${x}fr` : null);
    set('--pnx-fr-side', xSet ? `${100 - x}fr` : null);
    set('--pnx-sy', ySet ? String(y) : null);
    layout.root.toggleAttribute('data-pnx-sy', ySet);
    for (const axis of ['x', 'y'] as const) {
      const bar = layout.splitters[axis];
      bar.setAttribute('aria-valuenow', get(SPLIT_ID[axis]));
      bar.setAttribute('aria-valuemin', String(RANGE[axis][0]));
      bar.setAttribute('aria-valuemax', String(RANGE[axis][1]));
    }
  };
  return (id) => {
    if (id !== null && !WATCHED.has(id)) return;
    const html = env.doc.documentElement;
    html.setAttribute('data-pnx-layout', get('layout'));
    const d = read();
    html.setAttribute('data-pnx-side', d.side);
    html.setAttribute('data-pnx-current', d.current ? 'on' : 'off');
    html.setAttribute('data-pnx-notes', d.notes ? 'on' : 'off');
    html.setAttribute('data-pnx-timer', get('showTimer'));
    html.setAttribute('data-pnx-slides', get('showSlides'));
    setVars(d);
    const drawing = hooks.draw.tool !== 'pointer' && hooks.draw.tool !== 'none';
    if (get('showCurrent') === 'off' && drawing) {
      hooks.leaveTool();
      toast.show(t('toast.toolsOff'));
    }
    if (get('showSlides') === 'off' && hooks.tab() === 'slides') hooks.showNotesTab();
  };
}
