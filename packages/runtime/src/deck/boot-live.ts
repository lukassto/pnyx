// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { type Mode, translator } from '../dom/data';
import type { createCursor } from '../dom/cursor';
import { type Env, transportDeps } from '../dom/env';
import { createGoto } from '../dom/goto';
import { createHelp } from '../dom/help';
import type { createPageOverlay } from '../dom/ink';
import { createOverview } from '../dom/overview';
import type { createPrefs } from '../dom/prefs';
import { createToaster } from '../dom/toast';
import { acceptServerTransport } from '../dom/transport-event';
import { goView, takeHandoff } from '../dom/views';
import { keepAwake } from '../dom/wake';
import { parseLocation } from '../logic/hash';
import { createSession } from '../logic/session';
import type { PageSession } from '../logic/session-types';
import { selectTransports } from '../logic/transport';
import { cycleView, parseView } from '../logic/view';
import type { TbData } from '../types';
import { createActions } from './actions';
import { createChrome } from './chrome';
import type { DeckCtx } from './ctx';
import { createDraftView } from './draft';
import { deckFlows } from './flow-drive';
import { bindSliders } from './slider';
import { bindCorner } from './corner';
import { createIdleWatcher } from './idle';
import { bindInput } from './input';
import { createLookView } from './look-view';
import { createMedia } from './media';
import { createMarksGate } from './marks-gate';
import { applyDeckPrefs } from './prefs';
import { createDeckRenderer } from './render-state';
import { openAt } from './resume';
import { bindSessionEvents } from './session-events';
import type { createSlides } from './slides';
import { gateToasts } from './toast-gate';

interface LiveParts {
  readonly data: TbData;
  readonly stage: HTMLElement;
  readonly viewport: HTMLElement;
  readonly mode: Mode;
  readonly prefs: ReturnType<typeof createPrefs>;
  readonly slides: ReturnType<typeof createSlides>;
  readonly overlay: ReturnType<typeof createPageOverlay>;
  readonly cursor: ReturnType<typeof createCursor>;
}

function createDeckSession(env: Env, data: TbData, steps: readonly number[]): PageSession {
  const session = createSession({
    deckId: data.deckId,
    id: env.randomId(),
    limits: { total: data.slides.length, steps },
    clock: env.clock,
    transports: selectTransports(transportDeps(env), data.deckId),
  });
  acceptServerTransport(env, session);
  takeHandoff(env, session, data.deckId);
  return session;
}

/** Follows the address: a hash change moves the deck without starting the timer. */
function followHash(c: DeckCtx): void {
  const { win } = c.env;
  win.addEventListener('hashchange', () => {
    const p = parseLocation(win.location.search, win.location.hash, c.data.slides);
    if (p.slide !== null)
      c.session.go({ t: 'goto', slide: p.slide, step: p.step }, { keepTimer: true });
  });
}

/** The slide overview and the go-to-slide box, both leading to a `goto` on the session. */
function mountNavigators(c: DeckCtx, stage: HTMLElement) {
  const { env, session } = c;
  // Read on every open, so a slide that was swapped in the page shows up in the grid.
  const nodes = (): HTMLElement[] => Array.from(stage.querySelectorAll<HTMLElement>('.pnx-slide'));
  const overview = createOverview(env, c.data, nodes, c.t, (i) => {
    overview.close();
    session.go({ t: 'goto', slide: i });
  });
  env.doc.body.append(overview.el);
  const goto = createGoto(env, c.t, c.data.slides.length, (i) => {
    if (session.state().blackout.v !== 'none') session.blackout('none');
    session.go({ t: 'goto', slide: i });
  });
  c.chrome.root.append(goto.el);
  return { overview, goto };
}

function bindChromeButtons(
  c: DeckCtx,
  actions: ReturnType<typeof createActions>,
  help: { toggle(): void },
  toView: (mode: Parameters<typeof cycleView>[0]) => void,
): void {
  const { buttons, views } = c.chrome;
  buttons.speaker.addEventListener('click', actions.speaker);
  buttons.overview.addEventListener('click', actions.toggleOverview);
  buttons.fullscreen.addEventListener('click', actions.fullscreen);
  buttons.help.addEventListener('click', () => help.toggle());
  views.forEach((b, i) => b.addEventListener('click', () => toView(DEFAULTS.views[i] ?? 'deck')));
}

/** Everything a presented deck needs beyond the slides: chrome, session, input and the sync wiring. */
export function bootLive(
  env: Env,
  parts: LiveParts,
): { session: PageSession; stopInput: () => void } {
  const { data, stage, viewport, mode, prefs, slides, overlay } = parts;
  const { doc, win } = env;
  const t = translator(data);
  const chrome = createChrome(env, data, t);
  const help = createHelp(env, t, 'deck');
  doc.body.append(chrome.root, help.el);
  const session = createDeckSession(env, data, slides.steps);
  const c: DeckCtx = { env, data, t, session, settings: prefs.settings, slides, chrome, overlay };
  const toast = gateToasts(env, createToaster(env, chrome.toastHost), session);
  doc.documentElement.classList.toggle(
    'pnx-hide-ui',
    parseView(win.location.search, 'deck').hideUi,
  );
  const lastKey = `${DEFAULTS.storagePrefix}:${data.deckId}:${DEFAULTS.storeKeys.last}`;
  const { overview, goto } = mountNavigators(c, stage);
  const gate = createMarksGate(env.clock, () => render());
  const media = createMedia(c, toast);
  const flows = deckFlows(env, stage, mode, session);
  const render = createDeckRenderer(c, gate, lastKey, () => {
    media.sync();
    flows.sync();
  });
  const showLook = createLookView(doc.documentElement, overlay, gate);
  bindSessionEvents(c, {
    cursor: parts.cursor,
    drafts: createDraftView(env, overlay, session, prefs.settings),
    render,
    showLook,
    onSynced: () => {
      toast.sweep();
      media.synced();
    },
  });

  const toView = (m: Parameters<typeof cycleView>[0]): void =>
    goView(env, session, data.deckId, 'deck', m);
  const actions = createActions({
    env,
    t,
    session,
    toast,
    help,
    overview,
    goto,
    media,
    view: () => toView(cycleView('deck')),
    blank: () => input.blank,
  });
  const input = applyDeckPrefs(
    env,
    prefs.settings,
    { look: (l) => void showLook(l) },
    render,
    mode,
  );
  const stopInput = bindInput(env, viewport, {
    action: actions.act,
    raw: (e) => overview.isOpen() && overview.key(e.key),
    step: (d) => actions.act({ t: 'nav', to: d }),
    touch: () => input.touch,
    accel: () => input.accel,
    click: () => input.click && !overview.isOpen() && !help.isOpen(),
    activity: createIdleWatcher(env, chrome, input),
  });
  bindChromeButtons(c, actions, help, toView);
  const stops = [bindCorner(env, chrome.root), bindSliders(env, stage)];

  const start = openAt(env, { data, session, settings: prefs.settings, toast, t }, lastKey);
  render();
  if (start.mode === 'overview') overview.open(session.nav().slide);
  void keepAwake(env).then((ok) => ok && toast.show(t('toast.wakeOn')));
  followHash(c);
  return {
    session,
    stopInput: () => [stopInput, ...stops, media.stop, flows.stop].forEach((stop) => stop()),
  };
}
