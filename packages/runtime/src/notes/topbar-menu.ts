// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import { PRESET_NAMES } from '../logic/layout';
import type { PanelId } from '../logic/layout-tree';
import type { Ctx } from './ctx';
import { barButton, menuItem } from './bar-button';
import type { LayoutControl } from './layout-control';
import type { Popover, PopoverHost } from './popover';

export interface MenuActions {
  readonly secondScreen: () => void;
  readonly copyLink: () => void;
  readonly fullscreen: () => void;
  readonly exportMarks: () => void;
  readonly print: () => void;
  readonly resetTimer: () => void;
  readonly layoutNext: () => void;
  readonly layoutSwap: () => void;
  readonly layoutReset: () => void;
  /** Only offered in dev: write the marks file. */
  readonly sendMarks: () => void;
}

export interface MoreMenu {
  readonly popover: Popover;
  /** Show the dev-only menu items. */
  setDev(on: boolean): void;
}

const sep = (ctx: Ctx): HTMLElement =>
  h(ctx.env.doc, 'div', { class: 'pnx-menu-sep', role: 'separator' });

/** What the layout menu needs to list the hidden panels and bring every one back. */
export interface PanelState {
  /** Panels switched off in the settings, by their switch. */
  off(): readonly { panel: PanelId; show(): void }[];
  minimized(): readonly PanelId[];
  restore(panels: readonly PanelId[]): void;
  restoreAll(): void;
}

/** The hidden and minimised panels as one-click items, and Restore all panels. */
function panelItems(
  ctx: Ctx,
  state: PanelState,
  item: (label: string, run: () => void, keys?: string) => HTMLButtonElement,
): HTMLElement[] {
  const { t } = ctx;
  const name = (p: PanelId): string => t(`dock.panel.${p}`);
  const off = state.off().map((o) => item(t('menu.showPanel', { panel: name(o.panel) }), o.show));
  const min = state
    .minimized()
    .map((p) => item(t('dock.restorePanel', { panel: name(p) }), () => state.restore([p])));
  return [
    h(ctx.env.doc, 'div', { class: 'pnx-menu-head' }, t('menu.panels')),
    ...off,
    ...min,
    item(t('menu.restoreAll'), state.restoreAll),
  ];
}

/**
 * The one menu of the bar for the page: the arrangements with the current one ticked, the panels
 * that are hidden or minimised, swap and my layout, then the views and the things one does with a
 * talk (second screen, fullscreen, link, handout, marks, timer). It is rebuilt on every opening, so
 * what it lists is always the state of the page.
 */
export function createLayoutMenu(
  ctx: Ctx,
  pops: PopoverHost,
  d: {
    layout: LayoutControl;
    movePanel(): void;
    actions: MenuActions;
    views: HTMLElement;
    panels: PanelState;
  },
): MoreMenu {
  const { t, settings, env } = ctx;
  const close = (): void => popover.close(true);
  const item = (label: string, run: () => void, keys?: string): HTMLButtonElement =>
    menuItem(ctx, label, run, close, keys);
  const { layout, actions } = d;
  const presets = PRESET_NAMES.map((name) => {
    const b = item(t(`set.layout.${name}`), () => layout.preset(name));
    b.setAttribute('role', 'menuitemradio');
    b.setAttribute('data-layout', name);
    return b;
  });
  const send = item(t('marks.send'), actions.sendMarks);
  send.hidden = true;
  // The panel list changes with the page, so it is filled each time the menu opens.
  const hidden = h(env.doc, 'div', { class: 'pnx-menu-col' });
  const fill = (): void => {
    presets.forEach((b) =>
      b.setAttribute(
        'aria-checked',
        String(b.getAttribute('data-layout') === settings.get('layout')),
      ),
    );
    hidden.replaceChildren(...panelItems(ctx, d.panels, item));
  };
  const col = (...kids: HTMLElement[]): HTMLElement =>
    h(env.doc, 'div', { class: 'pnx-menu-col' }, ...kids);
  const head = (text: string): HTMLElement => h(env.doc, 'div', { class: 'pnx-menu-head' }, text);
  const panel = h(
    env.doc,
    'div',
    { class: 'pnx-menu pnx-menu-wide' },
    h(
      env.doc,
      'div',
      { class: 'pnx-menu-cols' },
      col(
        head(t('set.layout')),
        ...presets,
        sep(ctx),
        item(t('menu.layoutSwap'), layout.swap, '⇧A'),
        item(t('menu.movePanel'), d.movePanel),
        item(t('menu.saveMine'), layout.saveMine),
        item(t('menu.useMine'), layout.useMine),
        item(t('menu.layoutReset'), layout.reset),
      ),
      col(
        hidden,
        sep(ctx),
        head(t('view.label')),
        d.views,
        item(t('menu.second'), actions.secondScreen),
        item(t('deck.fullscreen'), actions.fullscreen, 'F'),
        item(t('menu.copyLink'), actions.copyLink),
        item(t('menu.print'), actions.print),
        item(t('menu.exportMarks'), actions.exportMarks),
        send,
        item(t('menu.resetTimer'), actions.resetTimer, 'R'),
      ),
    ),
  );
  fill();
  const popover = pops.make({
    trigger: barButton(ctx, { icon: 'layout', label: t('bar.layout'), keys: 'A', text: true }),
    panel,
    role: 'menu',
    label: t('bar.layout'),
    onOpen: fill,
  });
  return { popover, setDev: (on) => void (send.hidden = !on) };
}
