// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/**
 * Limits of the `scene` slide type. They keep a scene small enough to read on a stage and cheap
 * enough to animate, and every number the renderer writes into CSS comes from inside them.
 */
export const SCENE_LIMITS = {
  canvas: { minW: 400, maxW: 2000, minH: 200, maxH: 1200, w: 1600, h: 720 },
  /** Coordinates may sit a little outside the canvas: lint warns, the schema allows it. */
  coord: { min: -200, max: 2200 },
  size: { min: 16, max: 1400 },
  nodes: 24,
  edges: 32,
  groups: 6,
  lanes: 5,
  packets: 4,
  steps: 12,
  via: 4,
  pathNodes: 12,
  ids: 32,
  text: { label: 60, sub: 100, caption: 160, summary: 200 },
  words: { label: 6, sub: 12, edgeLabel: 3, caption: 24, summary: 30 },
  speed: { min: 40, max: 1200, initial: 220 },
  dwell: { max: 3000 },
  count: { max: 4 },
  trail: { max: 6 },
  interval: { min: 800, max: 8000, initial: 2400 },
  effectMs: { min: 200, max: 4000 },
  slider: { initial: 50 },
  /** More moving things than this at once is a warning. */
  motionDensity: 16,
} as const;
