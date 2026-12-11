// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { TbData } from '../types';
import type { Translate } from './data';
import type { Env } from './env';
import { h } from './h';

/** A thumbnail never plays: a video becomes its poster and a running frame is dropped. */
function stillMedia(env: Env, clone: HTMLElement | undefined): void {
  clone?.querySelectorAll('iframe').forEach((e) => e.remove());
  clone?.querySelectorAll('video').forEach((video) => {
    const poster = video.getAttribute('poster');
    video.replaceWith(
      poster === null ? '' : h(env.doc, 'img', { class: 'pnx-vid-poster', src: poster, alt: '' }),
    );
  });
}

/**
 * One button per slide: a scaled clone of the real slide, its number and its title. The scale and
 * size come from the custom properties of the container, so the overview grid and the slides tab
 * share this builder with different sizes.
 */
export function buildThumbs(
  env: Env,
  data: TbData,
  nodes: readonly HTMLElement[],
  t: Translate,
  go: (slide: number) => void,
): HTMLButtonElement[] {
  return data.slides.map((s, i) => {
    const clone = nodes[i]?.cloneNode(true) as HTMLElement | undefined;
    clone?.classList.add('is-active');
    clone?.removeAttribute('id');
    clone?.removeAttribute('inert');
    clone?.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
    // A running entrance animation must not restart in the copy: the thumbnail is the finished slide.
    clone?.removeAttribute('data-anim-run');
    clone?.querySelectorAll('[data-anim-run]').forEach((e) => e.removeAttribute('data-anim-run'));
    clone?.querySelectorAll('[data-build]').forEach((e) => e.classList.add('is-built'));
    stillMedia(env, clone);
    const cell = h(
      env.doc,
      'button',
      {
        type: 'button',
        class: 'pnx-thumb',
        title: t('deck.slideLabel', { n: i + 1, title: s.title }),
      },
      h(
        env.doc,
        'span',
        { class: 'pnx-thumb-box' },
        h(env.doc, 'span', { class: 'pnx-stage pnx-thumb-stage' }, clone ?? null),
      ),
      h(
        env.doc,
        'span',
        { class: 'pnx-thumb-cap' },
        h(env.doc, 'b', {}, String(i + 1)),
        h(env.doc, 'span', {}, s.title),
      ),
    );
    cell.addEventListener('click', () => go(i));
    return cell;
  });
}

/** Mark the thumbnail of the current slide. */
export function markCurrent(cells: readonly Element[], current: number): void {
  cells.forEach((c, i) => {
    c.classList.toggle('is-current', i === current);
    if (i === current) c.setAttribute('aria-current', 'true');
    else c.removeAttribute('aria-current');
  });
}
