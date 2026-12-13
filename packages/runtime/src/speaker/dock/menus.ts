// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { type Stroke, visibleMarks, visibleStrokes } from '../../logic/state';
import type { Ctx } from '../../notes/ctx';
import { createMarkActions } from '../../notes/mark-actions';
import type { IconName } from '../kit/icon-data';
import type { MenuItem } from '../kit/pop';
import type { Ui } from '../ui';

/** What the clear button and menu remove. */
export type ClearScope = 'both' | 'marks' | 'drawings' | 'all';

/** Black or white screen for the audience, or back to the slide. */
export function toggleBlank(ui: Ui, mode: 'black' | 'white'): void {
  const { session, t } = ui;
  const next = session.state().blackout.v === mode ? 'none' : mode;
  session.blackout(next);
  ui.toast(t(next === 'none' ? 'ui.tools.screenBack' : `ui.tools.screen.${next}`));
}

/** The screen actions of the More menu and the pins: icon, key and action. */
export const SCREEN: Readonly<
  Record<'black' | 'white' | 'overview', readonly [IconName, string, (ui: Ui) => void]>
> = {
  black: ['scrblack', 'B', (ui) => toggleBlank(ui, 'black')],
  white: ['scrwhite', 'W', (ui) => toggleBlank(ui, 'white')],
  overview: ['grid', 'G', (ui) => ui.act.openOverview()],
};

/** Undo, redo and clear of the marks and drawings, each with a toast. */
export function clearOps(ui: Ui, ctx: Ctx) {
  const { session, t } = ui;
  const marks = createMarkActions(ctx);
  const slide = (): number => session.nav().slide;
  const strokesOf = (n: number): readonly Stroke[] => visibleStrokes(session.state(), n);
  const restore = (saved: readonly (readonly [number, readonly Stroke[]])[]): void => {
    for (const [n, list] of saved)
      for (const s of list) session.addStroke(n, s.tool, s.color, s.pts);
  };
  const clear = (scope: ClearScope): void => {
    const slides = scope === 'all' ? ui.data.slides.map((_, i) => i) : [slide()];
    const saved = slides.map((n) => [n, strokesOf(n)] as const);
    const anyMarks = slides.some((n) => visibleMarks(session.state(), n).length > 0);
    if (scope !== 'drawings' && anyMarks) {
      if (scope === 'all') marks.clear();
      else marks.clear(slide());
    }
    if (scope === 'marks') return;
    for (const n of slides) session.clear(n);
    ui.toast(t(`ui.tools.cleared.${scope}`), {
      undo: () => {
        restore(saved);
      },
    });
  };
  return {
    clear,
    undo: (): void => {
      ui.toast(t(session.undo(slide()) ? 'toast.undone' : 'toast.nothingToUndo'));
    },
    redo: (): void => {
      ui.toast(t(session.redo(slide()) ? 'toast.redone' : 'toast.nothingToRedo'));
    },
  };
}

/** The menu of the clear button: on this slide, everywhere, and the clear on slide change. */
export function clearMenu(
  ui: Ui,
  ops: ReturnType<typeof clearOps>,
  anchor: Element,
  above: boolean,
): void {
  const { t, prefs } = ui;
  const items: MenuItem[] = [
    { label: t('ui.tools.onSlide') },
    { text: t('ui.tools.both'), kbd: 'Shift+Del', run: () => ops.clear('both') },
    { text: t('ui.tools.marksOnly'), run: () => ops.clear('marks') },
    { text: t('ui.tools.drawingsOnly'), kbd: 'C', run: () => ops.clear('drawings') },
    '-',
    { label: t('ui.tools.everywhere') },
    { text: t('ui.tools.allSlides'), run: () => ops.clear('all') },
    '-',
    {
      text: t('ui.tools.clearOnChange'),
      checked: prefs.get('clearOnChange'),
      run: () => ui.set('clearOnChange', !prefs.get('clearOnChange')),
    },
  ];
  ui.pops.menu(anchor, items, { above, align: 'end' });
}

/** The More menu of the toolbar: screen, what is pinned, position and arrange. */
export function moreMenu(ui: Ui, anchor: Element, above: boolean): void {
  const { t, prefs } = ui;
  const pins = prefs.get('dockPins');
  const keys = Object.keys(SCREEN) as (keyof typeof SCREEN)[];
  const items: MenuItem[] = [
    { label: t('ui.tools.screen') },
    ...keys.map((k) => ({
      text: t(`ui.tools.${k}`),
      icon: SCREEN[k][0],
      kbd: SCREEN[k][1],
      run: () => SCREEN[k][2](ui),
    })),
    '-',
    { label: t('ui.tools.showIn') },
    ...keys.map((k) => {
      const on = pins.includes(k);
      const name = t(`ui.tools.${k}`);
      return {
        text: name,
        checked: on,
        run: () =>
          ui.set(
            'dockPins',
            on ? pins.filter((x) => x !== k) : [...pins, k],
            t(on ? 'ui.tools.unpinned' : 'ui.tools.pinned', { name }),
          ),
      };
    }),
    '-',
    { label: t('ui.tools.toolbar') },
    ...(['bottom', 'top', 'left', 'right'] as const).map((p) => ({
      text: t(`ui.tools.moveTo.${p}`),
      checked: prefs.get('dock') === p,
      run: () => ui.set('dock', p, t('ui.tools.moved', { side: t(`ui.side.${p}`) })),
    })),
    { text: t('ui.tools.resetPos'), icon: 'reset', run: () => ui.set('dock', 'bottom') },
    { text: t('ui.bar.arrange'), icon: 'grip', run: () => ui.act.arrange(true) },
  ];
  ui.pops.menu(anchor, items, { above, align: 'end' });
}
