// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import {
  ENV_ARROW_EASE_MS,
  ENV_ARROW_THROTTLE_MS,
  ENV_BACKOFF_BASE_MS,
  ENV_BACKOFF_MAX_MS,
  ENV_CONTROLS_HIDE_MS,
  ENV_CONTROLS_ZONE_PCT,
  ENV_FRAME_LOAD_MS,
  ENV_HANDOFF_MS,
  ENV_HEARTBEAT_MS,
  ENV_LIVE_THROTTLE_MS,
  ENV_PAGES_DECK,
  ENV_PAGES_NOTES,
  ENV_PATHS_CAPABILITIES,
  ENV_PATHS_COMMAND,
  ENV_PATHS_EVENTS,
  ENV_POINTER_FADE_MS,
  ENV_POINTER_HIDE_MS,
  ENV_POINTER_THROTTLE_MS,
  ENV_PRESET_MS,
  ENV_REPEAT_MIN_MS,
  ENV_REPEAT_START_MS,
  ENV_REPEAT_STEADY_MS,
  ENV_TOAST_MS,
  ENV_TRANSITION_MS,
  LOOK_ON_COLOUR_DARK,
  LOOK_ON_COLOUR_LIGHT,
  LOOK_PALETTE_FIXED_BLUE,
  LOOK_PALETTE_FIXED_MAGENTA,
  LOOK_PALETTE_FIXED_YELLOW,
  LOOK_PALETTE_THEMED_ACCENT,
  LOOK_PALETTE_THEMED_ACCENT_ALT,
  LOOK_PALETTE_THEMED_BAD,
  LOOK_PALETTE_THEMED_GOOD,
  LOOK_PALETTE_THEMED_INK,
} from './generated';

/** Every tunable number of the runtime. Nothing else in src/ hardcodes a limit, delay or size. */
export const DEFAULTS = {
  protocolVersion: 1,
  /** The event on `document` that hands a server transport to the page. */
  transportEvent: 'pnyx:transport',
  /** The server transport: paths of the pnyx servers and the retry timing. */
  server: {
    events: ENV_PATHS_EVENTS,
    command: ENV_PATHS_COMMAND,
    capabilities: ENV_PATHS_CAPABILITIES,
    tokenKey: 'pnyx:token',
    baseBackoffMs: ENV_BACKOFF_BASE_MS,
    maxBackoffMs: ENV_BACKOFF_MAX_MS,
  },
  /**
   * Frames of video and demo slides. A player gets no popups and no forms. A demo may submit
   * forms, since it is an app of the presenter, and sends no referrer.
   */
  frames: {
    video: {
      sandbox: 'allow-scripts allow-same-origin',
      allow: 'autoplay; fullscreen; picture-in-picture',
      referrerpolicy: 'strict-origin-when-cross-origin',
    },
    demo: {
      sandbox: 'allow-scripts allow-same-origin allow-forms',
      allow: 'fullscreen',
      referrerpolicy: 'no-referrer',
    },
  },
  storagePrefix: 'pnyx',
  channelPrefix: 'pnyx',
  /** Message size caps in characters of the encoded JSON. */
  maxMessageChars: 65_536,
  maxStateChars: 524_288,
  maxStrokePoints: 600,
  maxStrokesPerSlide: 200,
  maxMarksPerSlide: 40,
  maxSlides: 500,
  maxIdChars: 64,
  seenRingSize: 256,
  heartbeatMs: ENV_HEARTBEAT_MS,
  /** A peer counts as gone after this many missed heartbeats. */
  heartbeatMisses: 3,
  pointerThrottleMs: ENV_POINTER_THROTTLE_MS,
  pointerFadeMs: ENV_POINTER_FADE_MS,
  /** A draft pin or box that stops moving is dropped after this long. */
  pointerHideMs: ENV_POINTER_HIDE_MS,
  liveThrottleMs: ENV_LIVE_THROTTLE_MS,
  /** Held navigation keys repeat slowly at first and speed up. */
  repeat: {
    startMs: ENV_REPEAT_START_MS,
    minMs: ENV_REPEAT_MIN_MS,
    ratio: 0.6,
    steadyMs: ENV_REPEAT_STEADY_MS,
  },
  /** Pen smoothing: how many neighbours on each side a point averages with. */
  smoothing: { off: 0, normal: 1, strong: 3 },
  /** Trail dots behind the pointer: how far a spot must move to count, and how many dots. */
  trail: { minDist: 0.012, pointerDots: 8 },
  toastMs: ENV_TOAST_MS,
  /** A frame that has not loaded after this long is removed. */
  frameLoadMs: ENV_FRAME_LOAD_MS,
  transitionMs: ENV_TRANSITION_MS,
  /** Default length of the scripted presets (typewriter, count-up). */
  presetMs: ENV_PRESET_MS,
  swipeMinPx: 48,
  swipeMaxVerticalRatio: 0.6,
  /** Pixel width of each edge click zone as a share of the viewport. */
  edgeZoneShare: 0.12,
  /** The deck controls: size of the hot corner in percent of the window, and the wait before they hide. */
  controls: { zonePct: ENV_CONTROLS_ZONE_PCT, hideMs: ENV_CONTROLS_HIDE_MS },
  strokeEpsilon: 0.0012,
  strokeDecimals: 4,
  eraseRadius: 0.025,
  markMinDrag: 0.03,
  marks: {
    maxTextChars: 280,
    maxRefChars: 80,
    maxNumber: 9999,
  },
  view: { handoffMs: ENV_HANDOFF_MS, hideParam: 'ui' },
  pages: { deck: ENV_PAGES_DECK, notes: ENV_PAGES_NOTES },
  /** Colour names a setting can pick. Tokens follow the theme, the others are fixed. */
  palette: {
    accent: `var(--pnx-accent, ${LOOK_PALETTE_THEMED_ACCENT})`,
    'accent-alt': `var(--pnx-accent-alt, ${LOOK_PALETTE_THEMED_ACCENT_ALT})`,
    good: `var(--pnx-good, ${LOOK_PALETTE_THEMED_GOOD})`,
    bad: `var(--pnx-bad, ${LOOK_PALETTE_THEMED_BAD})`,
    ink: `var(--pnx-ink, ${LOOK_PALETTE_THEMED_INK})`,
    yellow: LOOK_PALETTE_FIXED_YELLOW,
    blue: LOOK_PALETTE_FIXED_BLUE,
    magenta: LOOK_PALETTE_FIXED_MAGENTA,
  },
  /** Text colour on a typed marker colour: dark on light colours, light on dark ones. */
  onColour: { dark: LOOK_ON_COLOUR_DARK, light: LOOK_ON_COLOUR_LIGHT },
  /** The pen has four colour slots, the stroke stores the slot number. */
  penSlots: 4,
  /**
   * The mirrored mouse arrow on the deck. Its look comes from the look settings (src/logic/look.ts). Sizes live in the stylesheets of css/, as pixels
   * of height on a stage 1920 wide scaled with the stage, so the arrow reads on a projector. The
   * speaker page sends about 30 positions a second, the deck eases between them every frame and
   * fades the arrow when idle.
   */
  arrow: {
    throttleMs: ENV_ARROW_THROTTLE_MS,
    easeMs: ENV_ARROW_EASE_MS,
    settleDist: 0.0004,
  },
  /** Notes size in rem (16 px each): 14 px to 56 px, 24 px by default. */
  notes: { fontMin: 0.9, fontMax: 3.5, fontStep: 0.1, fontDefault: 1.5 },
  pacing: { toleranceSec: 15 },
  overview: {
    /** Smallest thumbnail that still counts as "the whole grid fits the window". */
    minThumbPx: 120,
    /** Narrowest thumbnail of a grid that scrolls, so a large deck stays readable in a small window. */
    scrollThumbPx: 160,
    /** Room kept for a classic scrollbar of a scrolling grid. */
    scrollbarPx: 16,
    gapPx: 16,
    padPx: 48,
  },
  speaker: {
    page: ENV_PAGES_NOTES,
    name: 'pnyx-notes',
    features: 'popup=yes,width=1280,height=800',
  },
  storeKeys: {
    last: 'last',
    font: 'font',
    tool: 'tool',
    marks: 'marks',
    handoff: 'handoff',
    draft: 'draft',
    hints: 'hints',
  },
  /** Keyboard-reachable tab order of the right column. */
  tabs: ['notes', 'marks', 'slides'],
  views: ['deck', 'presenter', 'split'],
} as const;
