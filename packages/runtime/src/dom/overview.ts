// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { PRESENT } from '../config/present';
import { gridLayout, gridMove } from '../logic/grid';
import type { TbData } from '../types';
import type { Translate } from './data';
import type { Env } from './env';
import { h, setVar } from './h';
import { buildThumbs, markCurrent } from './thumbs';

/** The grid of all slides. */
export interface Overview {
  readonly el: HTMLElement;
  open(current: number): void;
  close(): void;
  isOpen(): boolean;
  /** Arrow key handling inside the grid, returns true when the key was consumed. */
  key(key: string): boolean;
}

/**
 * Grid of thumbnails. Thumbnails are cloned slides scaled by one CSS variable, so they show the
 * real content. Enter or a click jumps to the slide.
 */
export function createOverview(
  env: Env,
  data: TbData,
  nodes: readonly HTMLElement[],
  t: Translate,
  go: (slide: number) => void,
): Overview {
  const el = h(env.doc, 'div', { class: 'pnx-overview', hidden: true, role: 'dialog' });
  const aspect = data.aspect.w / data.aspect.h;
  // The stage CSS falls back to 1920x1080, so the thumbnails inherit the deck's own size as the main stage has it.
  setVar(el, '--pnx-w', data.aspect.w);
  setVar(el, '--pnx-h', data.aspect.h);
  let selected = 0;
  let cols = 1;

  const mark = (): void => {
    Array.from(el.children).forEach((c, i) => c.classList.toggle('is-selected', i === selected));
    el.children[selected]?.scrollIntoView?.({ block: 'nearest' });
  };
  const layout = (): void => {
    const g = gridLayout(
      data.slides.length,
      env.win.innerWidth,
      env.win.innerHeight,
      aspect,
      PRESENT.overviewCaptionPx,
    );
    cols = g.cols;
    setVar(el, '--pnx-cols', g.cols);
    setVar(el, '--pnx-thumb-w', `${g.cellW}px`);
    setVar(el, '--pnx-thumb-scale', g.cellW / data.aspect.w);
  };
  // The grid is sized from the viewport, so a resize or zoom while it is open must lay it out again.
  env.win.addEventListener('resize', layout);
  return {
    el,
    open: (current) => {
      if (el.children.length === 0) el.replaceChildren(...buildThumbs(env, data, nodes, t, go));
      selected = current;
      // A focused button would take Enter and Space for itself, so the grid keys must own the focus.
      (env.doc.activeElement as HTMLElement | null)?.blur();
      layout();
      markCurrent(Array.from(el.children), current);
      el.hidden = false;
      mark();
    },
    close: () => {
      el.hidden = true;
    },
    isOpen: () => !el.hidden,
    key: (key) => {
      const dir = (
        { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' } as const
      )[key as 'ArrowLeft'];
      if (dir) selected = gridMove(selected, dir, cols, data.slides.length);
      else if (key === 'Enter' || key === ' ') go(selected);
      else return false;
      mark();
      return true;
    },
  };
}
