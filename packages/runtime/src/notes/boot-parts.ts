// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { createHelp } from '../dom/help';
import { createBlankView } from './blank';
import type { Ctx } from './ctx';
import type { DrawState } from './draw';
import type { DevApi } from './host';
import { createJump } from './jump';
import { createNotesScroll } from './notes-scroll';
import { createLayoutControl } from './layout-control';
import { bindSplitters } from './layout-splitters';
import { createDock } from './layout-dock';
import { createPalette } from './palette';
import { createPanelState } from './panel-state';
import { buildCommands } from './palette-commands';
import { createMarkParts } from './marks-setup';
import { createPanel } from './panel';
import type { Preview } from './preview';
import { createRenderer } from './render';
import { createShell } from './shell';
import { createSlidesList } from './slides-list';
import { createTabs } from './tabs';
import type { Timers } from './timers';
import type { Toolbar } from './toolbar';

/** The two values that change while the page lives and that several modules read. */
export interface LiveState {
  dev: DevApi | null;
  pinsOn: boolean;
}

/** What the page parts are built from: the context, previews and tools made before them. */
export interface PageInputs {
  readonly ctx: Ctx;
  readonly slides: HTMLElement[];
  readonly builds: number[];
  readonly help: ReturnType<typeof createHelp>;
  readonly current: Preview;
  readonly next: Preview;
  readonly timers: Timers;
  readonly draw: DrawState;
  readonly bar: Toolbar;
  readonly pops: Parameters<typeof createShell>[1];
  readonly live: LiveState;
}

/** The layout control, with the splitters of the two columns bound to it. */
function layoutOf(
  p: PageInputs,
  tabs: ReturnType<typeof createTabs>,
): ReturnType<typeof createLayoutControl> {
  const layout = createLayoutControl(p.ctx, {
    draw: p.draw,
    leaveTool: p.bar.leave,
    tab: tabs.current,
    showNotesTab: () => tabs.select('notes'),
  });
  bindSplitters(p.ctx, layout);
  return layout;
}

/** The panels, tabs, mark parts and shell of the page, and the repaint that ties them together. */
export function assembleParts(p: PageInputs) {
  const { ctx, current, next, live } = p;
  const { session } = ctx;
  const { overview, goto } = createJump(ctx, p.slides);
  const slidesList = createSlidesList(ctx, p.slides);
  const tabs = createTabs(ctx, () => slidesList.show(session.nav().slide));
  const panel = createPanel(ctx, p.builds, () =>
    overview.isOpen() ? overview.close() : overview.open(session.nav().slide),
  );
  const marks = createMarkParts(ctx, current, p.draw, p.bar);
  const layout = layoutOf(p, tabs);
  const dock = createDock(ctx, layout, () => {
    tabs.refresh();
    render();
  });
  const notesScroll = createNotesScroll(ctx);
  const panels = createPanelState(ctx, layout, dock);
  const shell = createShell(
    ctx,
    p.pops,
    tabs,
    p.help,
    marks.exporter,
    () => live.dev,
    dock.refresh,
    layout,
    p.bar,
    (query) => palette.open(query),
    panels,
  );
  const { topbar, settingsUi } = shell;
  const palette = createPalette(ctx, () =>
    buildCommands(ctx, {
      layout,
      dock,
      bar: p.bar,
      menu: shell.menu,
      panels,
      marks: marks.actions,
      font: (dir) => panel.font(dir),
      view: (m) => shell.switchView(m),
      help: () => void p.help.toggle(true),
      settings: () => topbar.settings.open(),
      layouts: () => topbar.menu.open(),
    }),
  );
  const render = createRenderer({
    slides: slidesList,
    blank: createBlankView(ctx, { topbar, panel, current }),
    ctx,
    panel,
    current,
    next,
    marksUi: marks.marksUi,
    tabs,
    timers: p.timers,
    store: marks.store,
    dev: () => live.dev,
    pins: () => live.pinsOn,
  });
  return {
    ...marks,
    overview,
    goto,
    tabs,
    panel,
    shell,
    topbar,
    settingsUi,
    layout,
    dock,
    palette,
    notesScroll,
    render,
  };
}
