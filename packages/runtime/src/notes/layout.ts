// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Translate } from '../dom/data';
import type { Env } from '../dom/env';
import { h } from '../dom/h';
import type { UiKey } from '../messages';
import type { PanelId } from '../logic/layout-tree';
import type { Tool } from './draw';

/** The drawing tools in toolbar order. */
export const TOOLS: readonly Exclude<Tool, 'none'>[] = [
  'pointer',
  'laser',
  'pen',
  'highlighter',
  'eraser',
  'mark',
];

const SLOTS = [
  'title',
  'switcher',
  'chip',
  'blank',
  'timers',
  'actions',
  'banner',
  'tools',
  'caption',
  'current',
  'stageHost',
  'nav',
  'next',
  'tabs',
  'fontbar',
  'notes',
  'marks',
  'dots',
] as const;

/** The page skeleton: named slots that other modules fill, and the view placement. */
export interface Layout {
  readonly root: HTMLElement;
  readonly slots: Record<(typeof SLOTS)[number], HTMLElement>;
  /** The three panes of the notes panel, by tab name. */
  readonly panes: Record<'notes' | 'marks' | 'slides', HTMLElement>;
  /** The notes panel with its tabs, so the view can move it. */
  readonly notesPanel: HTMLElement;
  /** The two columns, and the handles that resize them: between the columns and below the next slide. */
  readonly grid: HTMLElement;
  readonly splitters: { readonly x: HTMLElement; readonly y: HTMLElement };
  /** Where a docked arrangement is drawn instead of the grid. */
  readonly dock: HTMLElement;
  /** What each panel is made of, so a docked arrangement can move it whole into its frame. */
  readonly panels: Record<PanelId, HTMLElement>;
  /** The drag handle of each panel, empty until the dock fills it. */
  readonly grips: Partial<Record<PanelId, HTMLElement>>;
  /**
   * Arrange the page for a view. Presenter: slide, controls and tools on the left, next slide and
   * notes on the right. Split: tools on top, slide with the notes underneath, next slide and the
   * slide list on the right.
   */
  place(view: 'presenter' | 'split'): void;
}

/** The CSS class of each slot that is not the default `pnx-slot-<name>`. */
const SLOT_CLASS: Partial<Record<(typeof SLOTS)[number], string>> = {
  current: 'pnx-current',
  stageHost: 'pnx-stage-host',
  tools: 'pnx-tools',
  nav: 'pnx-nav',
  next: 'pnx-next',
  tabs: 'pnx-tabs',
  fontbar: 'pnx-fontbar',
  notes: 'pnx-notes-body',
  marks: 'pnx-marks-pane',
  dots: 'pnx-dots',
  caption: 'pnx-caption',
  banner: 'pnx-banner-host',
  switcher: 'pnx-switch',
  timers: 'pnx-timers-host',
  actions: 'pnx-actions',
};

/** One empty element per slot, with its class, so modules can fill them later. */
function createSlots(doc: Document, t: Translate, title: string): Layout['slots'] {
  const slots = Object.fromEntries(
    SLOTS.map((name) => [
      name,
      h(doc, name === 'title' ? 'span' : 'div', { class: SLOT_CLASS[name] ?? `pnx-slot-${name}` }),
    ]),
  ) as Layout['slots'];
  slots.title = h(doc, 'h1', { class: 'pnx-title' }, title);
  slots.current.append(slots.stageHost);
  slots.tools.setAttribute('role', 'toolbar');
  slots.tools.setAttribute('aria-label', t('tools.label'));
  return slots;
}

/** The static skeleton of the speaker page. Dynamic parts are filled by their own modules. */
export function createLayout(env: Env, t: Translate, title: string): Layout {
  const { doc } = env;
  const el = (
    tag: 'div' | 'span' | 'section' | 'aside' | 'header',
    cls: string,
    ...kids: Node[]
  ): HTMLElement => h(doc, tag, { class: cls }, ...kids);
  const slots = createSlots(doc, t, title);
  const label = (text: string): HTMLElement => h(doc, 'h2', { class: 'pnx-label' }, text);
  const panes = {
    notes: el('div', 'pnx-pane pnx-pane-notes', slots.notes),
    marks: el('div', 'pnx-pane pnx-pane-marks', slots.marks),
    slides: el('div', 'pnx-pane pnx-pane-slides', slots.dots),
  };
  // Three anchored columns, so what one shows or hides never moves the others.
  const mid = el('div', 'pnx-bar-mid', slots.timers);
  const header = el(
    'header',
    'pnx-bar',
    el('div', 'pnx-bar-start', slots.title, slots.switcher),
    mid,
    el('div', 'pnx-bar-end', slots.blank, slots.chip, slots.actions),
  );
  // The slide with its caption and buttons is one panel; in the grid its box does not exist for the layout.
  const pcurrent = el('div', 'pnx-pcurrent', slots.caption, slots.current, slots.nav);
  const main = el('section', 'pnx-col-main', pcurrent);
  const notesPanel = el(
    'div',
    'pnx-notes',
    el('div', 'pnx-notes-head', slots.tabs, slots.fontbar),
    panes.notes,
    panes.marks,
    panes.slides,
  );
  const nextWrap = el('div', 'pnx-next-wrap', label(t('notes.next')), slots.next);
  const splitters = {
    x: el('div', 'pnx-split pnx-split-x'),
    y: el('div', 'pnx-split pnx-split-y'),
  };
  const side = el('aside', 'pnx-col-side', nextWrap, splitters.y, notesPanel);
  const top = el('div', 'pnx-top');
  const grid = el('div', 'pnx-grid', main, splitters.x, side);
  const dock = el('div', 'pnx-dock');
  dock.hidden = true;
  const root = el('div', 'pnx-speaker', header, slots.banner, top, grid, dock);
  const place: Layout['place'] = (view) => {
    // A docked arrangement may have taken any panel, so every one goes back to its grid place.
    main.prepend(pcurrent);
    side.prepend(nextWrap, splitters.y);
    mid.append(slots.timers);
    if (view === 'split') {
      top.append(slots.tools);
      main.append(notesPanel);
      side.append(panes.slides);
    } else {
      main.append(slots.tools);
      side.append(notesPanel);
      notesPanel.append(panes.slides);
    }
    root.setAttribute('data-view', view);
  };
  place('presenter');
  const panels: Layout['panels'] = {
    current: pcurrent,
    tools: slots.tools,
    next: nextWrap,
    notes: notesPanel,
    slides: panes.slides,
    timer: slots.timers,
  };
  return { root, slots, panes, notesPanel, grid, splitters, dock, panels, grips: {}, place };
}

/** The message key of a tool's name. */
export const toolKey = (tool: Exclude<Tool, 'none'>): UiKey => `tool.${tool}`;
