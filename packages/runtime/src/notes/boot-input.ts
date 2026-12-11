// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { cycleView } from '../logic/view';
import type { assembleParts, PageInputs } from './boot-parts';
import { bindPreviewClick } from './preview-click';
import { createKeyActions } from './key-actions';
import { bindKeys } from './keyboard';
import { startLoops, wirePage } from './wire';
import { createTabIdentity } from './tab-identity';

type Parts = ReturnType<typeof assembleParts>;

/** Wire settings, session events, drawing, ticks, keys and preview clicks. Returns one stop function. */
export function bindPageInput(p: PageInputs, parts: Parts): () => void {
  const { ctx, current, next, draw, bar, timers, live } = p;
  const { settings } = ctx;
  const { render, shell, marksel, overview } = parts;
  const sendLook = wirePage(ctx, {
    panel: parts.panel,
    bar,
    overlays: [current.overlay, next.overlay],
    timers,
    topbar: parts.topbar,
    settingsUi: parts.settingsUi,
    layout: parts.layout,
    onMarks: parts.markTool.paint,
    render,
  });
  const tab = createTabIdentity(ctx, timers.el);
  tab();
  const stopLoops = startLoops(ctx, {
    current,
    draw,
    timers,
    sendLook,
    tab,
    removeMark: parts.actions.remove,
  });
  const stopKeys = bindKeys(
    ctx.env,
    createKeyActions({
      ctx,
      draw,
      bar,
      panel: parts.panel,
      tabs: parts.tabs,
      layout: parts.layout,
      notesScroll: parts.notesScroll,
      palette: parts.palette,
      layouts: parts.topbar.menu,
      dock: parts.dock,
      pops: p.pops,
      help: p.help,
      dev: () => live.dev,
      cycleView: () => shell.switchView(cycleView(shell.view())),
      goto: parts.goto,
      marksel,
      marks: parts.actions,
      overview,
      togglePins: () => {
        live.pinsOn = !live.pinsOn;
        render();
        return live.pinsOn;
      },
    }),
    parts.actions.remove,
    () => settings.get('keyAccel') === 'on',
    (e) => overview.isOpen() && overview.key(e.key),
    marksel.removeSelected,
  );
  const stopClick = bindPreviewClick(ctx, current, draw);
  return () => {
    stopKeys();
    stopClick();
    stopLoops();
  };
}
