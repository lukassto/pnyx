// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Charts, diagrams, image frames, step highlighting and per-slide language: `DEFAULTS.visuals`. */
export const VISUAL_DEFAULTS = {
  chart: {
    kinds: ['bar', 'line', 'donut'],
    maxLabels: 12,
    maxSeries: 5,
    /** Bars of all series together: more are too thin to read from a distance. */
    maxBars: 24,
    /** Segments of a donut: more than eight cannot be told apart or labelled directly. */
    maxSegments: 8,
    minLabels: 2,
    labelLength: 18,
    seriesName: 24,
    unit: 8,
    valueLength: 14,
  },
  diagram: {
    maxSource: 1500,
    maxLines: 60,
    maxNodes: 40,
    kinds: [
      'flowchart',
      'sequenceDiagram',
      'stateDiagram-v2',
      'erDiagram',
      'classDiagram',
      'gantt',
      'journey',
      'pie',
      'quadrantChart',
      'timeline',
      'mindmap',
    ],
    /** Largest SVG that the sanitizer accepts from a diagram renderer, in characters. */
    maxSvg: 400_000,
    /** The sanitizer allows a deeper tree for diagrams than for authored HTML. */
    maxSvgDepth: 40,
  },
  frames: ['none', 'browser', 'device', 'shadow', 'round'],
  effects: ['none', 'duotone'],
  /** Highlight steps of a code slide: `1-3|5|7-9` has three. */
  maxHighlightSteps: 8,
  maxIconName: 40,
  maxLang: 35,
} as const;
