// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { readStore, type Env } from '../dom/env';
import { createPrefs } from '../dom/prefs';
import { parseLocation } from '../logic/hash';
import { deckDefaults, urlLayout } from '../logic/layout';
import { redirectTarget } from '../logic/view';
import { showIntroBanner } from './banner';
import { findBootInput, lastSlideKey, mountPage, mountPreviews } from './boot-page';
import { bindPageInput } from './boot-input';
import { assembleParts, type LiveState } from './boot-parts';
import { type DrawState } from './draw';
import { exposeHost, loadEditBundle, tokenFromHash } from './host';
import { renderNotes } from './panel';
import { createPopoverHost } from './popover';
import { resumeTalk } from './resume';
import { createToolbar } from './toolbar';

/** Boot the speaker page. Returns a destroy function, or null without data. */
export function bootNotes(env: Env): (() => void) | null {
  const { win } = env;
  const input = findBootInput(env);
  if (!input) return null;
  const { data } = input;
  const prefs = createPrefs(env, data.deckId, {
    deck: deckDefaults(data.presenter),
    once: urlLayout(win.location.search),
  });
  const { settings } = prefs;
  // Read before the first paint, which stores the slide it shows.
  const remembered = Number(readStore(env, lastSlideKey(data.deckId)));
  const start = parseLocation(win.location.search, win.location.hash, data.slides);
  const target = redirectTarget('notes', win.location.href, settings.get('startView'));
  if (target !== null) {
    win.location.replace(target);
    return null;
  }
  const hashToken = tokenFromHash(win.location.hash);
  const { ctx, slides, builds, help } = mountPage(env, input, settings);
  const { session, layout } = ctx;

  const { current, next, timers } = mountPreviews(ctx, slides);

  const draw: DrawState = { tool: 'pointer', color: 0 };
  const bar = createToolbar(ctx, draw, current.el);
  const live: LiveState = { dev: null, pinsOn: true };
  const pops = createPopoverHost(env);
  const inputs = { ctx, slides, builds, help, current, next, timers, draw, bar, pops, live };
  const parts = assembleParts(inputs);
  const { render, shell, topbar, panel, tabs, marksel, markTool, exporter, store } = parts;

  const stopInput = bindPageInput(inputs, parts);

  tabs.select(shell.tab() ?? 'notes');
  topbar.setView(shell.view());
  topbar.setStatus(session.status());
  resumeTalk(ctx, start, remembered);
  store.restore();
  showIntroBanner(ctx, () => help.toggle(true));
  render();
  exposeHost(ctx, {
    preview: current,
    notes: panel.notes,
    hashToken,
    renderNotes: (slide) => renderNotes(ctx, panel.notes, slide),
    exportMarks: () => ({ markdown: exporter.markdown(), file: exporter.file() }),
    attach: (api) => {
      live.dev = api;
      store.setDev(api);
      topbar.setDev(true);
      layout.root.setAttribute('data-dev', '');
      render();
    },
  });
  loadEditBundle(env);
  return () => {
    stopInput();
    marksel.stop();
    markTool.stop();
    prefs.stop();
    session.close();
    current.stop();
    next.stop();
  };
}
