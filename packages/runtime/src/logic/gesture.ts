// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { PRESENT } from '../config/present';

/** A pointer release: how far it moved, where it ended and which button. */
export interface Release {
  /** Movement between pointer down and up, in pixels. */
  readonly dx: number;
  readonly dy: number;
  /** Where the pointer was released and how wide the page is. */
  readonly x: number;
  readonly width: number;
  readonly pointerType: string;
  readonly button: number;
  readonly modified: boolean;
}

/** Which gestures the settings allow. */
export interface GestureSettings {
  /** The "Click to advance" setting. */
  readonly click: boolean;
  /** The touch navigation setting: swipes and edge taps. */
  readonly touch: boolean;
}

type Step = 'next' | 'prev';

/** A plain click: a still, unmodified main-button press that is not a touch. */
const isClick = (r: Release): boolean =>
  Math.hypot(r.dx, r.dy) <= PRESENT.clickDragPx &&
  r.pointerType !== 'touch' &&
  r.button === 0 &&
  !r.modified;

/** A swipe or an edge tap of a finger. */
function touchStep(r: Release): Step | null {
  const { dx, dy } = r;
  if (Math.abs(dx) >= DEFAULTS.swipeMinPx)
    return Math.abs(dy) <= Math.abs(dx) * DEFAULTS.swipeMaxVerticalRatio
      ? dx < 0
        ? 'next'
        : 'prev'
      : null;
  if (Math.abs(dy) >= DEFAULTS.swipeMinPx || r.pointerType !== 'touch') return null;
  const zone = r.width * DEFAULTS.edgeZoneShare;
  if (r.x < zone) return 'prev';
  return r.x > r.width - zone ? 'next' : null;
}

/** What a released pointer means: a click zone, a swipe, an edge tap, or nothing. */
export function classifyRelease(r: Release, s: GestureSettings): Step | null {
  if (s.click && isClick(r)) return r.x < r.width * PRESENT.clickBackShare ? 'prev' : 'next';
  return s.touch ? touchStep(r) : null;
}
