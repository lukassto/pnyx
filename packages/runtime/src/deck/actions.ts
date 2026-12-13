// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Translate } from '../dom/data';
import type { Env } from '../dom/env';
import type { createHelp } from '../dom/help';
import type { Toaster } from '../dom/toast';
import { toggleFullscreen } from '../dom/wake';
import type { KeyAction } from '../logic/keys';
import { blankMode } from '../logic/presenter';
import type { PageSession } from '../logic/session-types';
import type { Goto } from '../dom/goto';
import type { Overview } from '../dom/overview';
import type { Media } from './media';
import { openSpeaker } from './speaker';

/** Ports the deck actions act on. */
export interface ActionDeps {
  readonly env: Env;
  readonly t: Translate;
  readonly session: PageSession;
  readonly toast: Toaster;
  readonly help: ReturnType<typeof createHelp>;
  readonly overview: Overview;
  readonly goto: Goto;
  readonly media: Media;
  /** Cycle to the next view (key V). */
  readonly view: () => void;
  /** The colour the B key shows (a setting). */
  readonly blank: () => 'black' | 'white';
}

/** What each key or button does on the deck page, with a toast for every visible action. */
export function createActions(d: ActionDeps): {
  act(a: KeyAction): void;
  fullscreen(): void;
  speaker(): void;
  toggleOverview(): void;
} {
  const { env, t, session, toast, help, overview } = d;
  const fullscreen = (): void => {
    void toggleFullscreen(env).then((ok) => {
      if (!ok) toast.show(t('toast.fullscreenFailed'));
    });
  };
  const speaker = (): void => {
    const ok = openSpeaker(env, session.nav().slide);
    toast.show(t(ok ? 'toast.speakerOpened' : 'toast.speakerBlocked'));
  };
  const toggleOverview = (): void => {
    if (overview.isOpen()) overview.close();
    else overview.open(session.nav().slide);
  };
  const lit = (): boolean => session.state().blackout.v !== 'none';
  const navigate = (a: Extract<KeyAction, { t: 'nav' }>): void => {
    if (overview.isOpen()) return;
    if (a.via === 'enter' && d.goto.commit()) return;
    if (a.via === 'backspace' && d.goto.backspace()) return;
    d.goto.cancel();
    if (lit()) session.blackout('none');
    else session.go({ t: a.to });
  };
  const blackout = (a: Extract<KeyAction, { t: 'blackout' }>): void => {
    const mode = blankMode(a.mode, d.blank());
    const was = session.state().blackout.v === mode;
    session.blackout(mode);
    if (!was) toast.show(t(mode === 'black' ? 'toast.blackout' : 'toast.whiteout'));
  };
  const escape = (): void => {
    if (d.goto.cancel()) return;
    if (d.media.closeDemo()) return;
    if (help.isOpen()) help.toggle(false);
    else if (overview.isOpen()) overview.close();
    else if (lit()) session.blackout('none');
  };
  const handlers: { [K in KeyAction['t']]?: (a: Extract<KeyAction, { t: K }>) => void } = {
    digit: (a) => {
      if (!overview.isOpen()) d.goto.digit(a.d);
    },
    nav: navigate,
    blackout,
    fullscreen,
    overview: toggleOverview,
    help: () => help.toggle(),
    speaker,
    demo: () => d.media.demo(),
    media: () => d.media.play(),
    motion: () => {
      const paused = !session.state().motion.v;
      session.motion(paused);
      toast.show(t(paused ? 'toast.motionPaused' : 'toast.motionResumed'));
    },
    view: () => d.view(),
    escape,
  };
  const act = (a: KeyAction): void => {
    (handlers[a.t] as ((a: KeyAction) => void) | undefined)?.(a);
  };
  return { act, fullscreen, speaker, toggleOverview };
}
