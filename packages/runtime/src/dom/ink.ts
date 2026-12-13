// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { type Look, PEN_COLORS } from '../logic/look';
import { type Mark, type SyncState, visibleMarks, visibleStrokes } from '../logic/state';
import { strokePath } from '../logic/strokes';
import type { Env } from './env';
import { h, svg } from './h';
import { type MarkSelection, createMarkSelection } from './ink-select';
import { createRegion } from './ink-region';
import { createLaser } from './ink-laser';
import { colorValue, createMarkNodes, place, type MarkNodeOptions } from './ink-marks';

interface RenderOptions {
  /** Draw the strokes. Off when the speaker keeps drawings private from the deck. */
  readonly strokes?: boolean;
  /** Draw the marks. Off for private marks and after P. */
  readonly marks?: boolean;
  /** Which of a slide's marks to draw, for the deck's fade and clear options. */
  readonly only?: (marks: readonly Mark[]) => readonly Mark[];
}

/** What the audience page uses of the overlay. */
export interface PageOverlay {
  readonly el: HTMLElement;
  render(state: SyncState, slide: number, o?: RenderOptions): void;
  /** Apply the colours and trail of the look. Sizes and widths come from properties on the page. */
  style(look: Look): void;
  laser(on: boolean, x: number, y: number): void;
  live(tool: 'pen' | 'highlighter', color: number, pts: readonly number[]): void;
  /** Preview of the next pin. */
  ghost(at: readonly [number, number] | null): void;
  /** Hover or drag box in 0..1 stage coordinates. `eased` tracks hovered blocks, not drags. */
  region(
    r: { x: number; y: number; w: number; h: number } | null,
    label: string,
    eased: boolean,
  ): void;
  /** A new stage size (a `fill` stage follows the window): redraws the strokes at that size. */
  resize(w: number, h: number): void;
}

/** The overlay of the speaker page, which also lights, selects and outlines marks. */
export interface Overlay extends PageOverlay {
  /** Pin or box under the pointer on the page, or its list row: the counterpart lights up. */
  highlight(id: string | null): void;
  /** Outline one mark as selected (null for none). It survives repaints until the mark is gone. */
  select(id: string | null): void;
  /** Pulse one mark for a moment, after a click on its list row. */
  flash(id: string, ms: number): void;
}

/**
 * The layer above a slide: strokes, marks and the laser dot, in stage coordinates. Marks are sized
 * in screen pixels (`--u` is one screen pixel in stage units), so a pin looks the same on the small
 * preview and on a projector. `interactive` pins are buttons: the speaker page clicks and focuses
 * them, the audience deck page only shows them.
 */
export function createPageOverlay(
  env: Env,
  aspect: { w: number; h: number },
  opts: MarkNodeOptions = {},
  selected: () => string | null = () => null,
): PageOverlay {
  const { doc } = env;
  const size = { w: aspect.w, h: aspect.h };
  const board = svg(doc, 'svg', { class: 'pnx-ink', viewBox: `0 0 ${size.w} ${size.h}` });
  const committed = svg(doc, 'g');
  const draft = svg(doc, 'g');
  board.append(committed, draft);
  const marks = h(doc, 'div', { class: 'pnx-marks' });
  const ghost = h(doc, 'div', { class: 'pnx-ghost pnx-mark-pin', hidden: true }, h(doc, 'b'));
  const region = createRegion(doc);
  const el = h(doc, 'div', { class: 'pnx-overlay' }, board, marks, ghost, region.el);
  const laser = createLaser(env, el);
  let look: Look | null = null;
  const markNodes = createMarkNodes(doc, opts, selected);

  const path = (t: 'pen' | 'highlighter', color: number, pts: readonly number[]): SVGElement => {
    const hl = t === 'highlighter';
    return svg(doc, 'path', {
      d: strokePath(pts, size.w, size.h),
      class: hl ? 'pnx-stroke pnx-hl' : 'pnx-stroke',
      stroke: colorValue(look?.[PEN_COLORS[color] ?? 'penColor1']),
    });
  };

  let last: Parameters<PageOverlay['render']> | null = null;
  const render: PageOverlay['render'] = (state, slide, o = {}) => {
    last = [state, slide, o];
    committed.replaceChildren(
      ...(o.strokes === false
        ? []
        : visibleStrokes(state, slide).map((s) => path(s.tool, s.color, s.pts))),
    );
    const list = visibleMarks(state, slide);
    marks.replaceChildren(
      ...(o.marks === false ? [] : (o.only ? o.only(list) : list).flatMap(markNodes)),
    );
  };

  return {
    el,
    render,
    style: (s) => {
      look = s;
      laser.style(s);
    },
    laser: laser.move,
    live: (t, color, pts) =>
      draft.replaceChildren(...(pts.length > 0 ? [path(t, color, pts)] : [])),
    ghost: (at) => {
      ghost.hidden = at === null;
      if (at) place(ghost, at[0], at[1]);
    },
    region: region.show,
    resize: (w, h) => {
      if (w === size.w && h === size.h) return;
      size.w = w;
      size.h = h;
      board.setAttribute('viewBox', `0 0 ${w} ${h}`);
      draft.replaceChildren();
      if (last) render(...last);
    },
  };
}

/** The overlay of the speaker page: the page overlay plus selecting, lighting and flashing marks. */
export function createOverlay(
  env: Env,
  aspect: { w: number; h: number },
  opts: MarkNodeOptions,
): Overlay {
  const later: { selection?: MarkSelection } = {};
  const page = createPageOverlay(env, aspect, opts, () => later.selection?.selected() ?? null);
  const marks = page.el.querySelector<HTMLElement>('.pnx-marks');
  if (!marks) throw new Error('overlay without marks layer');
  later.selection = createMarkSelection(env, page.el, marks);
  return { ...page, ...later.selection };
}
