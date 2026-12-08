// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { createFrame, isAllowedFrame } from '../dom/frame';
import type { Toaster } from '../dom/toast';
import type { DeckCtx } from './ctx';

/** The element that carries the address of a frame the runtime may create. */
export const FACADE = '[data-pnx-embed]';

/** The players of the page: what a click or the key K does, and what leaving a slide does. */
export interface Players {
  /** Key K on the slide on show: plays or pauses a video, or loads a player. */
  play(slide: HTMLElement | undefined): void;
  /** Removes the listeners of this page. */
  stop(): void;
}

/**
 * Click-to-load players and local videos. Nothing is requested before the presenter clicks. A
 * frame that does not load in time is taken away, so the link beside it stays the way out, and
 * leaving the slide removes the frame and pauses a video.
 */
export function createPlayers(c: DeckCtx, toast: Toaster, fromDisk: () => boolean): Players {
  const { env, data, t } = c;
  const hosts = data.network?.hosts ?? [];
  const base = env.win.location.href;
  const nodes = (): HTMLElement[] =>
    Array.from(env.doc.querySelectorAll<HTMLElement>('.pnx-viewport > .pnx-stage > .pnx-slide'));
  let toldKeys = false;

  const failFrame = (facade: HTMLElement, key: Parameters<typeof t>[0]): void => {
    facade.querySelector('iframe')?.remove();
    facade.removeAttribute('data-playing');
    toast.show(t(key));
  };

  const load = (facade: HTMLElement): void => {
    const url = facade.getAttribute('data-pnx-embed') ?? '';
    if (facade.querySelector('iframe') !== null) return;
    if (fromDisk()) return void toast.show(t('toast.mediaFile'));
    if (!env.win.navigator.onLine) return void toast.show(t('toast.mediaOffline'));
    if (!isAllowedFrame(url, hosts, base)) return void toast.show(t('toast.mediaRefused'));
    const frame = createFrame(env, 'video', url, facade.getAttribute('data-pnx-embed-title') ?? '');
    facade.append(frame);
    facade.setAttribute('data-playing', '');
    const stop = env.clock.after(DEFAULTS.frameLoadMs, () =>
      failFrame(facade, 'toast.mediaFailed'),
    );
    frame.addEventListener('load', () => {
      stop();
      // Once the presenter clicks into the player, the keys go to the player.
      if (!toldKeys) toast.show(t('toast.mediaKeys'));
      toldKeys = true;
    });
    frame.addEventListener('error', () => {
      stop();
      failFrame(facade, 'toast.mediaFailed');
    });
  };

  const onClick = (e: MouseEvent): void => {
    const target = e.target as HTMLElement | null;
    // The copies of the slides in the overview are pictures: they never start a player.
    if (target?.closest('.pnx-thumb')) return;
    const facade = target?.closest('[data-pnx-play]')?.closest<HTMLElement>(FACADE);
    if (facade) load(facade);
  };
  env.doc.addEventListener('click', onClick);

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

  return {
    stop: () => env.doc.removeEventListener('click', onClick),
    play: (slide) => {
      const video = slide?.querySelector('video');
      if (video) return void (video.paused ? video.play().catch(() => undefined) : video.pause());
      const facade = slide?.querySelector<HTMLElement>(FACADE);
      if (!facade) return void toast.show(t('toast.mediaNone'));
      if (facade.querySelector('iframe')) toast.show(t('toast.mediaControls'));
      else load(facade);
    },
  };
}
