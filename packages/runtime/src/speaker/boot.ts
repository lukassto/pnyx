// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ENV_SPEAKER_HINT_DELAY_MS } from '../config/generated';
import { createGoto } from '../dom/goto';
import { readStore, type Env } from '../dom/env';
import { createPrefs } from '../dom/prefs';
import { parseLocation } from '../logic/hash';
import { deckDefaults, urlLayout } from '../logic/layout';
import { redirectTarget } from '../logic/view';
import { findBootInput, lastSlideKey } from '../notes/boot-page';
import { exposeHost, loadEditBundle, pageToken } from '../notes/host';
import { bindKeys } from '../notes/keyboard';
import { resumeTalk } from '../notes/resume';
import { type Dialogs, installDialogs } from './dialogs';
import { createKeyActions } from './keys';
import { mountSpeaker } from './mount';
import { assemblePage, type Page } from './page';
import { type LiveState, wireSpeaker } from './wire';

type Wired = ReturnType<typeof wireSpeaker>;

/** The keys of the page, with the typed slide number and the overview grid seeing them first. */
function bindPageKeys(page: Page, dialogs: Dialogs, live: LiveState, wired: Wired): () => void {
  const { ui } = page;
  const { env } = ui;
  const goto = createGoto(env, ui.t, ui.data.slides.length, (i) => ui.talk.go(i));
  ui.kit.layer.append(goto.el);
  const { overview } = dialogs;
  return bindKeys(
    env,
    createKeyActions(page, {
      goto,
      layouts: dialogs.layouts,
      dev: () => live.dev,
      closeOverview: () => {
        if (!overview.isOpen()) return false;
        overview.close();
        return true;
      },
      togglePins: () => {
        live.pinsOn = !live.pinsOn;
        wired.render();
        return live.pinsOn;
      },
    }),
    page.marks.actions.remove,
    () => ui.settings.get('keyAccel') === 'on',
    (e) => overview.isOpen() && overview.key(e.key),
    page.marks.marksel.removeSelected,
  );
}

/** Boot the speaker page. Returns a destroy function, or null without data. */
export function bootSpeaker(env: Env): (() => void) | null {
  const { win } = env;
  const input = findBootInput(env);
  if (!input) return null;
  const { data } = input;
  const legacy = createPrefs(env, data.deckId, {
    deck: deckDefaults(data.presenter),
    once: urlLayout(win.location.search),
  });
  const { settings } = legacy;
  const remembered = Number(readStore(env, lastSlideKey(data.deckId)));
  const start = parseLocation(win.location.search, win.location.hash, data.slides);
  const target = redirectTarget('notes', win.location.href, settings.get('startView'));
  if (target !== null) {
    win.location.replace(target);
    return null;
  }
  const hashToken = pageToken(env);
  const mounted = mountSpeaker(env, input, settings);
  const live: LiveState = { dev: null, pinsOn: true };
  const edit = (): void => {
    if (live.dev) live.dev.toggleEdit();
    else mounted.ui.toast(mounted.ui.t('ui.notes.needsDev'));
  };
  const page = assemblePage(mounted, edit);
  const { ui, ctx } = page;
  ui.act.render = () => wired.render(true);
  const wired = wireSpeaker(page, live);
  const dialogs = installDialogs(page, () => live.dev, edit);
  const stopKeys = bindPageKeys(page, dialogs, live, wired);
  page.work.render();
  page.bar.render();
  resumeTalk(ctx, start, remembered);
  page.marks.store.restore();
  wired.render(true);
  env.clock.after(ENV_SPEAKER_HINT_DELAY_MS, page.hint.show);
  exposeHost(ctx, {
    preview: page.current,
    notes: page.panels.notesText,
    hashToken,
    renderNotes: () => page.notes.chip(),
    exportMarks: () => ({
      markdown: page.marks.exporter.markdown(),
      file: page.marks.exporter.file(),
    }),
    attach: (api) => {
      live.dev = api;
      page.marks.store.setDev(api);
      if (api.layouts) dialogs.layouts.useFiles(api.layouts);
      ui.kit.app.setAttribute('data-dev', '');
      wired.render(true);
    },
  });
  loadEditBundle(env);
  return () => {
    stopKeys();
    dialogs.stop();
    wired.stop();
    page.stop();
    legacy.stop();
    ui.tips.stop();
    ui.session.close();
  };
}
