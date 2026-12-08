// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { createFrame, isAllowedFrame } from '../dom/frame';
import type { Toaster } from '../dom/toast';
import type { DeckCtx } from './ctx';
import { createDemoOverlay } from './demo-overlay';

/** What the video and demo slides need from the deck page. */
export interface Media {
  /** Brings the page in line with the shared state: opens or closes the demo. */
  sync(): void;
  /** Key K: plays or pauses the video of the slide on show. */
  play(): void;
  /** Key U: opens or closes the demo of the slide on show. */
  demo(): void;
  /** Closes an open demo. Returns false when none was open, so Esc can do its other work. */
  closeDemo(): boolean;
}

const FACADE = '[data-pnx-embed]';
const DEMO = 'a[data-pnx-demo]';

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

  const load = (facade: HTMLElement): void => {
    const url = facade.getAttribute('data-pnx-embed') ?? '';
    if (facade.querySelector('iframe') !== null) return;
    if (fromDisk()) return void toast.show(t('toast.mediaFile'));
    if (!isAllowedFrame(url, hosts, base)) return void toast.show(t('toast.mediaRefused'));
    facade.append(
      createFrame(env, 'video', url, facade.getAttribute('data-pnx-embed-title') ?? ''),
    );
    facade.setAttribute('data-playing', '');
  };

  env.doc.addEventListener('click', (e) => {
    const target = e.target as HTMLElement | null;
    // The copies of the slides in the overview are pictures: they never start a player.
    if (target?.closest('.pnx-thumb')) return;
    const facade = target?.closest('[data-pnx-play]')?.closest<HTMLElement>(FACADE);
    if (facade) load(facade);
  });

  c.slides.onActivate(({ index }) => {
    nodes().forEach((node, i) => {
      if (i === index) return;
      node.querySelectorAll('video').forEach((video) => video.pause());
      node.querySelectorAll<HTMLElement>(`${FACADE}[data-playing]`).forEach((facade) => {
        facade.querySelector('iframe')?.remove();
        facade.removeAttribute('data-playing');
      });
    });
    const auto = nodes()[index]?.querySelector<HTMLVideoElement>('video[data-pnx-autoplay]');
    auto?.play().catch(() => toast.show(t('toast.mediaBlocked')));
  });

  const embedLink = (): HTMLAnchorElement | null =>
    current()?.querySelector<HTMLAnchorElement>('a[data-pnx-demo="embed"]') ?? null;

  const sync = (): void => {
    const wanted = session.state().demo.v;
    const link = embedLink();
    if (!wanted) {
      if (overlay.isOpen()) toast.show(t('toast.demoClosed'));
      return overlay.close();
    }
    const url = link?.getAttribute('data-pnx-embed') ?? '';
    if (link === null || fromDisk() || !isAllowedFrame(url, hosts, base)) return closeDemoState();
    if (overlay.isOpen()) return;
    overlay.open(url, link.getAttribute('data-pnx-embed-title') ?? '');
    toast.show(t('toast.demoOpened'));
  };

  return {
    sync,
    closeDemo: () => {
      if (!overlay.isOpen()) return false;
      closeDemoState();
      return true;
    },
    demo: () => {
      const link = current()?.querySelector<HTMLAnchorElement>(DEMO) ?? null;
      if (link === null) return void toast.show(t('toast.demoNone'));
      if (link.getAttribute('data-pnx-demo') === 'embed' && !fromDisk())
        return session.demo(!session.state().demo.v);
      link.click();
      toast.show(t('toast.demoWindow'));
    },
    play: () => {
      const node = current();
      const video = node?.querySelector('video');
      if (video) return void (video.paused ? video.play().catch(() => undefined) : video.pause());
      const facade = node?.querySelector<HTMLElement>(FACADE);
      if (!facade) return void toast.show(t('toast.mediaNone'));
      if (facade.querySelector('iframe')) toast.show(t('toast.mediaControls'));
      else load(facade);
    },
  };
}
