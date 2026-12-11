// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import { PRESET_NAMES } from '../logic/layout';
import { PRESET_TREES } from '../logic/layout-tree';
import type { Ctx } from './ctx';
import { barButton } from './bar-button';
import type { LayoutControl } from './layout-control';
import { mineSection } from './layout-mine';
import { layoutThumb } from './layout-thumb';
import type { Popover, PopoverHost } from './popover';
import { panelRows } from './layout-panels';
import { drawerHead } from './settings-head';
import { filterSettings } from './settings-search';
import type { MenuActions, PanelState } from './topbar-menu';

/** A button that closes nothing by itself; the actions that change the page close the modal first. */
const button =
  (ctx: Ctx) =>
  (label: string, run: () => void, cls = 'pnx-btn pnx-small') => {
    const b = h(ctx.env.doc, 'button', { type: 'button', class: cls }, label);
    b.addEventListener('click', run);
    return b;
  };

/** The built-in layouts as cards: a thumbnail drawn from the tree, the name and one line on what it is for. */
function presetsSection(ctx: Ctx, layout: LayoutControl, close: () => void): HTMLElement {
  const { env, t, settings } = ctx;
  const cards = PRESET_NAMES.map((name) => {
    const card = h(
      env.doc,
      'button',
      { type: 'button', class: 'pnx-srow pnx-lcard pnx-lpreset', 'data-layout': name },
      layoutThumb(ctx, PRESET_TREES[name]),
      h(
        env.doc,
        'span',
        { class: 'pnx-ltext' },
        h(env.doc, 'span', { class: 'pnx-lname' }, t(`set.layout.${name}`)),
        h(env.doc, 'span', { class: 'pnx-ldesc' }, t(`layout.desc.${name}`)),
      ),
    );
    card.addEventListener('click', () => {
      close();
      layout.preset(name);
    });
    return card;
  });
  const sync = (): void =>
    cards.forEach((c) =>
      c.classList.toggle('is-on', c.getAttribute('data-layout') === settings.get('layout')),
    );
  settings.subscribe((id) => (id === null || id === 'layout') && sync());
  sync();
  return h(
    env.doc,
    'section',
    { class: 'pnx-ssection' },
    h(env.doc, 'h3', {}, t('layouts.presets')),
    h(env.doc, 'div', { class: 'pnx-lgrid' }, ...cards),
  );
}

/** The views and the actions of a talk, in the last tab. */
function viewSection(
  ctx: Ctx,
  views: HTMLElement,
  actions: MenuActions,
  close: () => void,
): { el: HTMLElement; send: HTMLElement } {
  const { t } = ctx;
  const go = (label: string, run: () => void): HTMLButtonElement =>
    button(ctx)(
      label,
      () => {
        close();
        run();
      },
      'pnx-btn pnx-small pnx-srow-btn',
    );
  const send = go(t('marks.send'), actions.sendMarks);
  send.hidden = true;
  const el = h(
    ctx.env.doc,
    'section',
    { class: 'pnx-ssection' },
    h(ctx.env.doc, 'h3', {}, t('view.label')),
    h(ctx.env.doc, 'div', { class: 'pnx-srow' }, views),
    h(
      ctx.env.doc,
      'div',
      { class: 'pnx-srow pnx-lactions' },
      go(t('menu.second'), actions.secondScreen),
      go(t('deck.fullscreen'), actions.fullscreen),
      go(t('menu.copyLink'), actions.copyLink),
      go(t('menu.print'), actions.print),
      go(t('menu.exportMarks'), actions.exportMarks),
      send,
      go(t('menu.resetTimer'), actions.resetTimer),
    ),
  );
  return { el, send };
}

/**
 * The Layout modal: the same frame as the settings, with tabs for the built-in layouts, my
 * layouts, the panels and the view. The search filters across the tabs, Escape closes, and every
 * layout that is applied closes it and offers Undo in a message.
 */
export function createLayoutModal(
  ctx: Ctx,
  pops: PopoverHost,
  d: { layout: LayoutControl; actions: MenuActions; views: HTMLElement; panels: PanelState },
): { popover: Popover; setDev(on: boolean): void } {
  const { env, t } = ctx;
  const close = (): void => popover.close(true);
  const mine = mineSection(ctx, d.layout, button(ctx), close);
  const panels = panelRows(ctx, d.layout, d.panels);
  const view = viewSection(ctx, d.views, d.actions, close);
  const sections = [presetsSection(ctx, d.layout, close), mine.el, panels.el, view.el];
  const head = drawerHead(ctx, sections, close, t('bar.layout'), 'pnx-layouts-search');
  const body = h(env.doc, 'div', { class: 'pnx-sbody' }, ...sections, head.empty);
  head.search.addEventListener('input', () => filterSettings(body, head.empty, head.search.value));
  const panel = h(
    env.doc,
    'div',
    { class: 'pnx-modal pnx-layouts' },
    head.el,
    h(env.doc, 'div', { class: 'pnx-smain' }, head.nav, body),
  );
  head.bind(panel);
  const popover = pops.make({
    trigger: barButton(ctx, { icon: 'layout', label: t('bar.layout'), keys: '⇧L', text: true }),
    panel,
    role: 'dialog',
    label: t('bar.layout'),
    onOpen: () => {
      mine.fill();
      panels.fill();
    },
  });
  panel.classList.add('pnx-drawer');
  return { popover, setDev: (on) => void (view.send.hidden = !on) };
}
