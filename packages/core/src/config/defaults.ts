// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { SLIDE_TRANSITIONS, TRANSITIONS } from './transitions';
import { VISUAL_DEFAULTS } from './defaults-visuals';

/**
 * The one place for every default value and limit (the visual ones live in `defaults-visuals.ts`).
 * Schemas, validators and docs read from here, so a limit changes in exactly one line. Limits
 * exist so that layouts cannot overflow.
 */
export const DEFAULTS = {
  deck: {
    schemaVersion: 1,
    maxSlides: 60,
    maxSourceBytes: 1_000_000,
    maxDurationMinutes: 480,
    lang: 'en',
    /** Share of the planned duration that the slide timings may differ by before a warning. */
    timingTolerance: 0.15,
  },
  slide: {
    maxIdLength: 48,
    maxNotesLength: 4000,
    /** Cue lines in the notes of one slide before a warning. */
    maxNoteCues: 12,
    minTimingSeconds: 5,
    maxTimingSeconds: 3600,
    maxMarks: 6,
  },
  text: {
    title: 80,
    subtitle: 160,
    kicker: 40,
    statement: 200,
    paragraph: 280,
    cardText: 160,
    listItem: 120,
    cell: 60,
    stepTitle: 30,
    label: 40,
    short: 24,
    note: 100,
    caption: 120,
    meta: 80,
    quote: 240,
    author: 60,
    url: 300,
    path: 200,
    code: 1200,
    /** 28 lines fill a slide with no title at the smallest size; `fitCode` checks the rest. */
    codeLines: 28,
    codeLineLength: 80,
    codeFilename: 40,
    calloutTitle: 32,
    calloutText: 90,
    /** One line of a shell command on a step or a demo, and the lines a command may have. */
    commandLine: 44,
    commandLines: 3,
    /** The short code line at the foot of a card. */
    cardCode: 48,
    statValue: 6,
    alt: 160,
    templateValue: 200,
  },
  /** Word limits from the design system. They keep text legible at presentation distance. */
  words: {
    title: 10,
    subtitle: 18,
    statement: 18,
    statLabel: 8,
    quote: 30,
    cardHeading: 5,
    cardBody: 20,
    cardBodyWithFour: 8,
    /** Body of a step on a ring (`flow: cycle`): the cards are smaller than in a row. */
    stepCycleDescription: 10,
    compareItem: 10,
    stepLabel: 4,
    stepDescription: 14,
    tableCell: 6,
    caption: 20,
    closingHeadline: 6,
    agendaItem: 8,
    listItem: 8,
    listDescription: 14,
    short: 6,
    calloutTitle: 4,
    calloutText: 12,
  },
  items: {
    cards: { min: 2, max: 6 },
    /** From this many cards on, every body keeps to `words.cardBodyWithFour`. */
    cardsDense: 4,
    compareItems: { min: 1, max: 5 },
    steps: { min: 3, max: 5 },
    tableColumns: { min: 2, max: 5 },
    tableRows: { min: 1, max: 6 },
    /** Columns a table may highlight at once. */
    tableHighlights: 2,
    timeline: { min: 4, max: 6 },
    agenda: { min: 3, max: 6 },
    images: { min: 1, max: 3 },
    links: { min: 2, max: 8 },
    list: { min: 3, max: 8 },
    /** From this many items on, a list slide sets its items in two columns. */
    listTwoColumns: 6,
    highlightLines: 28,
    /** Callout cards next to a code listing, and line ranges per card. */
    callouts: { max: 5, ranges: 4 },
  },
  /** Charts, diagrams, image frames, step highlighting and per-slide language. */
  visuals: VISUAL_DEFAULTS,
  /** Video and demo slides. */
  media: {
    /** Seconds: ten hours is longer than any talk. */
    maxSeconds: 36_000,
    /** Characters of the hash that Vimeo adds to the link of an unlisted video. */
    maxHashLength: 16,
    demoModes: ['window', 'embed'],
    /** A video longer than this many minutes gets a hint to show only a part. */
    longMinutes: 10,
  },
  theme: {
    builtIn: [
      'cyan-mint',
      'clean-light',
      'warm-editorial',
      'mono-terminal',
      'bold-gradient',
      'mono-bw',
    ],
    /**
     * `fill`, the default, takes the shape of the window within a range, see the fill stage in
     * config/theme.yaml. The fixed shapes are for older projectors and fixed-format exports.
     */
    aspectRatios: ['fill', '16:9', '16:10', '4:3'],
    /**
     * Bounds of `typeScale` on the fill stage. Above the upper bound the design canvas would be
     * smaller than the fixed frames the layouts are checked on.
     */
    typeScale: { min: 0.75, max: 1.333 },
    /** Stage densities of the fill stage: each sets typeScale and the side margin. */
    stageDensities: ['compact', 'comfortable', 'roomy'],
    maxColors: 24,
    maxFontFiles: 8,
    minScale: 0.6,
    maxScale: 1.6,
    maxLength: 64,
  },
  /** Layers, slide numbers, progress and motion: the design fields of themes and slides. */
  design: {
    maxLayers: 3,
    layerPositions: [
      'full',
      'center',
      'left',
      'right',
      'top',
      'bottom',
      'top-left',
      'top-right',
      'bottom-left',
      'bottom-right',
    ],
    layerFades: ['none', 'left', 'right', 'top', 'bottom'],
    /** Height of a placed layer as a share of the slide height, in percent. */
    layerSize: { min: 10, max: 120, initial: 70 },
    layerOpacity: { min: 0.02, max: 1, initial: 0.5 },
    /** A full-bleed layer gets this scrim unless it names its own, so text on it stays legible. */
    layerScrimFull: 0.55,
    maxScrim: 0.9,
    maxBlurPx: 40,
    /** Slide types a layer list may name in `on`. */
    maxLayerTypes: 8,
    /** `on: content` means every slide type except these. */
    nonContentTypes: ['title', 'section', 'closing'],
    /** A layer this strong without a scrim behind text gets a warning. */
    strongOpacity: 0.6,
    strongScrim: 0.4,
    /** Tokens of `brand.slideNumber`: `{n}` the slide, `{nn}` two digits, `{total}` the count. */
    slideNumberTokens: ['n', 'nn', 'total'],
    slideNumberDefault: '{n} / {total}',
    maxSlideNumber: 24,
    slideNumberPositions: ['bottom-right', 'bottom-left'],
    progressStyles: ['bar', 'none'],
    progressPositions: ['top', 'bottom'],
    progressSize: { min: 2, max: 12 },
    transitions: TRANSITIONS,
    stagger: { min: 0, max: 300 },
    duration: { min: 150, max: 1200 },
    flows: ['line', 'cycle'],
    arrows: ['chevron', 'line', 'curve', 'none'],
    flowAnimations: ['none', 'sequence', 'pulse', 'travel'],
    drives: ['click', 'auto'],
    repeats: ['once', 'loop'],
    /** Milliseconds each step stays lit with `drive: auto`. */
    interval: { min: 800, max: 6000, initial: 2000 },
  },
  template: {
    maxVariables: 24,
    maxPlaceholders: 200,
  },
  ops: {
    maxOperations: 100,
  },
  /**
   * Phrases that starter templates and agents leave behind. A slide that still says one of them is
   * not finished. Matched as whole words, ignoring case, in display text and in notes.
   */
  placeholders: [
    'the one thing to remember goes here',
    'your name',
    'your title here',
    'explain the first idea in one line',
    'explain the second idea in one line',
    'explain the third idea in one line',
    'add your text here',
    'click to edit',
    'insert title',
    'lorem ipsum',
    'todo',
    'tbd',
    'placeholder',
  ],
  /** Extensibility: trust levels, per-slide look fields, custom slides, sanitizer and template limits. */
  extend: {
    trust: ['strict', 'extended', 'custom'],
    transitions: SLIDE_TRANSITIONS,
    densities: ['compact', 'normal', 'spacious'],
    aligns: ['left', 'center'],
    buildModes: ['none', 'items'],
    applies: ['this', 'following'],
    styleColors: ['accent', 'bg', 'ink', 'muted', 'surface'],
    backgroundPresets: ['aurora', 'dusk', 'ocean', 'ember', 'mono', 'mesh', 'noise', 'grid'],
    /** Class names that the renderer owns. Authors cannot use them in `class` or in HTML. */
    reservedPrefixes: ['pnx-', 's-'],
    /** Renderer classes that authors may use in HTML and layouts: stable styling hooks. */
    publicClasses: [
      'pnx-ico',
      'pnx-icon-chip',
      'pnx-heading',
      'pnx-hero',
      'pnx-kicker',
      'pnx-lead',
    ],
    maxHtml: 6000,
    maxClassNames: 4,
    maxBackground: 200,
    maxCustomKeys: 24,
    maxCustomItems: 12,
    maxCustomText: 400,
    maxBrandText: 400,
    /** The person's own words at the start of a deck: what it is about, and how it should look. */
    maxBriefRequest: 4000,
    maxBriefLook: 400,
  },
  sanitize: {
    maxInput: 40_000,
    maxDepth: 24,
    maxAttrValue: 400,
    maxStyleDeclarations: 24,
    maxSvgPoints: 4000,
  },
  css: { maxBytes: 20_000, maxRules: 300, maxDeclarations: 2000, maxDepth: 3 },
  /** Limits of the logic-free layout template language. */
  layoutLang: {
    maxSource: 20_000,
    maxNodes: 2000,
    maxDepth: 8,
    maxIterations: 400,
    maxOutput: 120_000,
    maxPartialDepth: 4,
  },
} as const;
