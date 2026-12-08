// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { isAllowedFrame } from '../dom/frame';
import type { Toaster } from '../dom/toast';
import type { DeckCtx } from './ctx';
import { createDemoOverlay } from './demo-overlay';
import { createPlayers, FACADE } from './players';

/** What the video and demo slides need from the deck page. */
export interface Media {
  /** Brings the page in line with the shared state: opens or closes the demo. */
  sync(): void;
  /** Key K: plays or pauses the video of the slide on show. */
  play(): void;
  /** Key U: opens or closes the demo of the slide on show. */
  demo(): void;
  /**
   * The link to the other page is up. A demo that the shared state shows as open at that moment
   * is left over from an earlier run, so it is closed and not shown: a frame needs a click.
   */
  synced(): void;
  /** Removes the listeners of this page. */
  stop(): void;
  /** Closes an open demo. Returns false when none was open, so Esc can do its other work. */
  closeDemo(): boolean;
}

const DEMO = 'a[data-pnx-demo]';

/** A page from disk cannot play a player or a framed demo: show the links and drop the dead buttons. */
function showLinksOnly(doc: Document): void {
  doc.querySelectorAll<HTMLElement>(FACADE).forEach((el) => {
    el.removeAttribute('data-pnx-embed');
    el.setAttribute('data-state', 'link');
    el.querySelectorAll('[data-pnx-play], .pnx-facade-note').forEach((part) => part.remove());
    if (el.getAttribute('data-pnx-demo') === 'embed') el.setAttribute('data-pnx-demo', 'window');
  });
}

/**
 * Click-to-load players, local videos and the demo overlay. Nothing is requested before the
 * presenter clicks: the frame of a player is created on the click, the frame of a demo when it
 * opens, and both are removed again when the slide is left.
 */
export function createMedia(c: DeckCtx, toast: Toaster): Media {
  const { env, data, t, session } = c;
  const hosts = data.network?.hosts ?? [];
  const base = env.win.location.href;
  const nodes = (): HTMLElement[] =>
    Array.from(env.doc.querySelectorAll<HTMLElement>('.pnx-viewport > .pnx-stage > .pnx-slide'));
  const current = (): HTMLElement | undefined => nodes()[session.nav().slide];
  const closeDemoState = (): void => session.demo(false);
  const overlay = createDemoOverlay(env, t, closeDemoState);

  // A page opened from disk has no origin to send. YouTube then answers error 153 and Firefox shows nothing.
  const fromDisk = (): boolean => env.win.location.protocol === 'file:';
  if (fromDisk()) showLinksOnly(env.doc);
  // Nothing opens from the state the page found at start: a frame needs a key or a press on the speaker page after that.
  let live = false;
  let openAt = -1;

  const players = createPlayers(c, toast, fromDisk);

  const embedLink = (): HTMLAnchorElement | null =>
    current()?.querySelector<HTMLAnchorElement>('a[data-pnx-demo="embed"]') ?? null;

  const sync = (): void => {
    if (!live) return;
    const wanted = session.state().demo.v;
    const link = embedLink();
    if (!wanted) {
      if (overlay.isOpen()) toast.show(t('toast.demoClosed'));
      return overlay.close();
    }
    const url = link?.getAttribute('data-pnx-embed') ?? '';
    // A stale flag, another slide, a page from disk or an address that is not allowed: nothing opens.
    if (link === null || fromDisk() || !isAllowedFrame(url, hosts, base)) return closeDemoState();
    // The page of another slide is not the page of this one, so it closes and a new press opens the new one.
    if (overlay.isOpen() && openAt !== session.nav().slide) return closeDemoState();
    if (overlay.isOpen()) return;
    openAt = session.nav().slide;
    overlay.open(url, link.getAttribute('data-pnx-embed-title') ?? '');
    toast.show(t('toast.demoOpened'));
  };

  return {
    sync,
    stop: () => {
      players.stop();
      overlay.close();
    },
    synced: () => {
      live = true;
      if (session.state().demo.v) closeDemoState();
    },
    closeDemo: () => {
      if (!overlay.isOpen()) return false;
      closeDemoState();
      return true;
    },
    demo: () => {
      live = true;
      const link = current()?.querySelector<HTMLAnchorElement>(DEMO) ?? null;
      if (link === null) return void toast.show(t('toast.demoNone'));
      if (link.getAttribute('data-pnx-demo') === 'embed' && !fromDisk())
        return session.demo(!session.state().demo.v);
      link.click();
      toast.show(t('toast.demoWindow'));
    },
    play: () => players.play(current()),
  };
}
