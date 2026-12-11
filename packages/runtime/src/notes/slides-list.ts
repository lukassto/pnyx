// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { PRESENT } from '../config/present';
import { setVar } from '../dom/h';
import { buildThumbs, markCurrent } from '../dom/thumbs';
import { canvasOf } from '../logic/stage';
import type { Ctx } from './ctx';

export interface SlidesList {
  /** Build the thumbnails on first use, and mark the current slide. */
  show(slide: number): void;
}

/** The Slides tab (and the list beside the notes in Split): every slide with its number and title. */
export function createSlidesList(ctx: Ctx, nodes: readonly HTMLElement[]): SlidesList {
  const { env, data, t, session, layout } = ctx;
  const host = layout.slots.dots;
  const w = PRESENT.slidesThumbPx;
  const canvas = canvasOf(data.aspect);
  setVar(host, '--pnx-w', canvas.w);
  setVar(host, '--pnx-h', canvas.h);
  setVar(host, '--pnx-thumb-w', `${w}px`);
  setVar(host, '--pnx-thumb-scale', w / canvas.w);
  let cells: HTMLButtonElement[] = [];
  return {
    show: (slide) => {
      const visible =
        layout.root.getAttribute('data-tab') === 'slides' ||
        layout.root.getAttribute('data-view') === 'split' ||
        layout.root.hasAttribute('data-pnx-slides-apart');
      if (cells.length === 0) {
        if (!visible) return;
        cells = buildThumbs(env, data, nodes, t, (i) => session.go({ t: 'goto', slide: i }));
        host.replaceChildren(...cells);
      }
      markCurrent(cells, slide);
      if (visible) cells[slide]?.scrollIntoView?.({ block: 'nearest' });
    },
  };
}
