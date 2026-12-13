// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { PRESENT } from '../config/present';
import { gridCycle, gridKey, gridLayout } from '../logic/grid';
import type { TbData } from '../types';
import type { Translate } from './data';
import type { Env } from './env';
import { h, setVar } from './h';
import { createModalScope } from './modal';
import { buildThumbs, markCurrent } from './thumbs';
import { canvasOf } from '../logic/stage';

/** The grid of all slides. */
export interface Overview {
  readonly el: HTMLElement;
  open(current: number): void;
  close(): void;
  isOpen(): boolean;
  /** Navigation key handling inside the grid, returns true when the key was consumed. */
  key(key: string): boolean;
}

/** Clicks on the backdrop close the grid. Focus stays on the grid, so Tab moves the selection instead. */
function bindGridEvents(el: HTMLElement, close: () => void, cycle: (back: boolean) => void): void {
  el.addEventListener('click', (e) => {
    if (e.target === el) close();
  });
  el.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || el.hidden) return;
    e.preventDefault();
    cycle(e.shiftKey);
  });
}

/**
 * Grid of thumbnails. Thumbnails are cloned slides scaled by one CSS variable, so they show the
 * real content. Enter or a click jumps to the slide, a click on the backdrop closes it. The grid
 * is modal: the page behind it is inert, Tab cycles the selection, and closing returns the focus.
 * The slides are read again on every open, so the grid never shows an older state of the deck.
 */
export function createOverview(
  env: Env,
  data: TbData,
  nodes: readonly HTMLElement[] | (() => readonly HTMLElement[]),
  t: Translate,
  go: (slide: number) => void,
): Overview {
  const el = h(env.doc, 'div', {
    class: 'pnx-overview',
    hidden: true,
    role: 'dialog',
    tabindex: '-1',
    'aria-modal': 'true',
    'aria-label': t('deck.overview'),
  });
  const modal = createModalScope(env, el);
  const canvas = canvasOf(data.aspect);
  const aspect = canvas.w / canvas.h;
  // The stage CSS falls back to 1920x1080, so the thumbnails inherit the deck's own size as the main stage has it.
  setVar(el, '--pnx-w', canvas.w);
  setVar(el, '--pnx-h', canvas.h);
  let selected = 0;
  let cols = 1;
  let pageRows = 1;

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
    pageRows = g.pageRows;
    setVar(el, '--pnx-cols', g.cols);
    setVar(el, '--pnx-thumb-w', `${g.cellW}px`);
    setVar(el, '--pnx-thumb-scale', g.cellW / canvas.w);
  };
  // The grid is sized from the viewport, so a resize or zoom while it is open must lay it out again.
  env.win.addEventListener('resize', layout);
  const close = (): void => {
    if (el.hidden) return;
    el.hidden = true;
    modal.leave();
  };
  bindGridEvents(el, close, (back) => {
    selected = gridCycle(selected, back, data.slides.length);
    mark();
  });
  return {
    el,
    open: (current) => {
      const live = typeof nodes === 'function' ? nodes() : nodes;
      const cells = buildThumbs(env, data, live, t, go);
      // Thumbnails are for the mouse here: the grid keys and Tab own the keyboard.
      cells.forEach((c) => c.setAttribute('tabindex', '-1'));
      el.replaceChildren(...cells);
      selected = current;
      layout();
      markCurrent(cells, current);
      el.hidden = false;
      modal.enter();
      // A focused button would take Enter and Space for itself, so the grid keys must own the focus.
      el.focus({ preventScroll: true });
      mark();
    },
    close,
    isOpen: () => !el.hidden,
    key: (key) => {
      const next = gridKey(selected, key, { cols, pageRows, count: data.slides.length });
      if (next !== null) selected = next;
      else if (key === 'Enter' || key === ' ') go(selected);
      else return false;
      mark();
      return true;
    },
  };
}
