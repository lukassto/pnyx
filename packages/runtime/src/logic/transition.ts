// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { parseTransition } from './hooks';
import type { TransitionStyle } from './hooks';

export interface TransitionSpec {
  /** `slide-y` is the vertical slide. */
  readonly style: TransitionStyle | 'slide-y';
  /** Run the movement the other way round, for `slide-right` and `slide-down`. */
  readonly flip: boolean;
}

/**
 * Reads a `data-transition` value: fade, zoom, none, slide, rise, slide-left, -right, -up or -down.
 * `slide` and `rise` follow the direction of the move: going back runs them the other way.
 */
export function parseTransitionSpec(
  value: string | null | undefined,
  fallback: TransitionStyle = 'fade',
): TransitionSpec {
  const direction = /^slide-(left|right|up|down)$/.exec(
    value === 'rise' ? 'slide-up' : (value ?? ''),
  )?.[1];
  if (direction === undefined) return { style: parseTransition(value, fallback), flip: false };
  const vertical = direction === 'up' || direction === 'down';
  return {
    style: vertical ? 'slide-y' : 'slide',
    flip: direction === 'right' || direction === 'down',
  };
}

export interface ViewTransitionContext {
  /** The page runs inside a frame, such as the deck embedded in a website. */
  readonly framed: boolean;
  readonly visibility: string;
  readonly supported: boolean;
}

/**
 * Whether `document.startViewTransition` may be used. Chromium can crash the tab when a view
 * transition snapshots a large, scaled stage inside a subframe, so framed pages, hidden pages and
 * browsers without the API use the plain CSS cross-fade of the slides instead.
 */
export const viewTransitionAllowed = (ctx: ViewTransitionContext): boolean =>
  ctx.supported && !ctx.framed && ctx.visibility === 'visible';
