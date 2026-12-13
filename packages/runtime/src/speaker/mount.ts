// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { markCorner, translator } from '../dom/data';
import type { Env } from '../dom/env';
import { hintStore } from '../dom/prefs';
import { takeHandoff } from '../dom/views';
import type { SettingId, Settings } from '../logic/settings';
import type { BootInput } from '../notes/boot-page';
import type { Ctx } from '../notes/ctx';
import { createNotesSession } from '../notes/setup';
import type { Oklch } from './logic/colour';
import { el } from './kit/dom';
import { createKit } from './kit/host';
import { createOverlays } from './kit/overlay';
import { createPops } from './kit/pop';
import { bindTips } from './kit/tip';
import { createToasts } from './kit/toast';
import type { RecentPort } from './kit/cpick';
import { createPrefStore } from './logic/prefs-store';
import { deckPrefs, urlPrefs } from './logic/presets';
import { createTalk } from './talk';
import { type Ui, emptyActions, prefSetter } from './ui';
import { type Panels, createPanels } from './work/panels';

/** The speaker page before its parts are wired: the context, the panels and the deck's slides. */
export interface Mounted {
  readonly ui: Ui;
  readonly ctx: Ctx;
  readonly panels: Panels;
  readonly slides: HTMLElement[];
  readonly builds: number[];
}

const RECENT_PREFIX = 'pnyx:speaker-recent-';

/** Recent colours per picker, kept in local storage. */
function recentStore(env: Env): RecentPort {
  return {
    get: (key) => {
      try {
        const raw = env.storage?.getItem(RECENT_PREFIX + key);
        const list: unknown = raw ? JSON.parse(raw) : [];
        return Array.isArray(list) ? (list as Oklch[]) : [];
      } catch {
        return [];
      }
    },
    set: (key, list) => {
      try {
        env.storage?.setItem(RECENT_PREFIX + key, JSON.stringify(list));
      } catch {
        // Recent colours are a convenience; they last for this page.
      }
    },
  };
}

/** Build the app root, the interface kit, the preferences, the session and the panels. */
export function mountSpeaker(env: Env, input: BootInput, settings: Settings): Mounted {
  const { doc } = env;
  const { data, root, tpl } = input;
  const t = translator(data);
  doc.documentElement.setAttribute('data-pnx-scheme', data.theme.scheme);
  doc.documentElement.setAttribute('data-pnx-mark', markCorner(tpl.content));
  const { slides, builds, session } = createNotesSession(env, data, tpl);
  takeHandoff(env, session, data.deckId);
  const prefs = createPrefStore(
    env.storage,
    (ids) => {
      for (const id of ids) settings.write(id as SettingId, null, true);
    },
    urlPrefs(env.win.location.search),
    deckPrefs(data.presenter),
  );
  const app = el(doc, 'div', { class: 'pnx-ui-app' });
  root.replaceChildren(app);
  const kit = createKit(env, t, app, () => prefs.get('tips'));
  const pops = createPops(kit);
  const tips = bindTips(kit);
  const toast = createToasts(kit);
  const ovl = createOverlays(kit, () => {
    pops.closeAll();
    tips.hide();
  });
  const talk = createTalk(env, data, session, settings, prefs);
  const ui: Ui = {
    env,
    doc,
    data,
    t,
    kit,
    pops,
    tips,
    toast,
    ovl,
    prefs,
    settings,
    session,
    talk,
    recent: recentStore(env),
    set: prefSetter(prefs, toast),
    act: emptyActions(),
  };
  const panels = createPanels(ui);
  const ctx: Ctx = {
    env,
    data,
    t,
    session,
    toast: {
      show: (text, action) => {
        toast(text, action ? { action } : undefined);
      },
      clear: () => undefined,
    },
    layout: {
      root: app,
      slots: { tools: panels.dock, marks: panels.markList, fontbar: panels.actions.notes },
      panes: { notes: panels.el.notes },
    },
    settings,
    hints: hintStore(env),
  };
  return { ui, ctx, panels, slides, builds };
}
