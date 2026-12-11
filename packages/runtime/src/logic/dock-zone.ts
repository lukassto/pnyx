// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Zone } from './dock';

/** A rectangle in page pixels. */
export interface Box {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** The middle of an area, as a share of each side, that stacks a panel as a tab. */
const CENTER = 0.3;
/** How close to the edge of the whole page a drop docks at that edge, in pixels. */
const PAGE_EDGE_PX = 28;

/** The zone of `box` under the point: the middle stacks, otherwise the nearest edge. */
export function zoneAt(x: number, y: number, box: Box): Zone {
  const fx = (x - box.left) / (box.width || 1);
  const fy = (y - box.top) / (box.height || 1);
  if (Math.abs(fx - 0.5) < CENTER / 2 + 0.05 && Math.abs(fy - 0.5) < CENTER / 2 + 0.05)
    return 'center';
  const near: [Zone, number][] = [
    ['left', fx],
    ['right', 1 - fx],
    ['top', fy],
    ['bottom', 1 - fy],
  ];
  return near.reduce((a, b) => (b[1] < a[1] ? b : a))[0];
}

/** The edge of the page the point is at, or null when it is inside. */
export function pageEdgeAt(x: number, y: number, box: Box): Exclude<Zone, 'center'> | null {
  if (x - box.left < PAGE_EDGE_PX) return 'left';
  if (box.left + box.width - x < PAGE_EDGE_PX) return 'right';
  if (y - box.top < PAGE_EDGE_PX) return 'top';
  if (box.top + box.height - y < PAGE_EDGE_PX) return 'bottom';
  return null;
}

/** Where the panel would land, drawn as a rectangle: half of the area, a quarter of the page, or the whole area for a tab. */
export function previewBox(box: Box, zone: Zone, page: boolean): Box {
  const share = page ? 0.25 : 0.5;
  const { left, top, width, height } = box;
  switch (zone) {
    case 'left':
      return { left, top, width: width * share, height };
    case 'right':
      return { left: left + width * (1 - share), top, width: width * share, height };
    case 'top':
      return { left, top, width, height: height * share };
    case 'bottom':
      return { left, top: top + height * (1 - share), width, height: height * share };
    default:
      return box;
  }
}
