// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Codes of the browser lint. They live in their own list so the lint package can map rules to them. */
const BROWSER_LINT_CODES = [
  'E_LINT_OVERFLOW',
  'E_LINT_OUTSIDE_SAFE_AREA',
  'E_LINT_FONT_TOO_SMALL',
  'E_LINT_LOW_CONTRAST',
  'E_LINT_ORPHAN_WORD',
  'E_LINT_IMAGE_LOW_RES',
  'E_LINT_IMAGE_DISTORTED',
  'E_LINT_ASSET_MISSING',
  'E_LINT_ASSET_BLOCKED',
  'E_LINT_TITLE_MISALIGNED',
  'E_LINT_OFF_GRID',
  'E_LINT_CARD_HEIGHT',
  'E_LINT_TEXT_OVERLAP',
  'E_LINT_OFF_TOKEN_COLOR',
  'E_LINT_TOO_MANY_FONTS',
  'E_LINT_TOO_MANY_SIZES',
  'E_LINT_CYRILLIC_GLYPHS',
  'E_LINT_TOO_DENSE',
  'E_LINT_LOW_FILL',
  'E_LINT_COLUMN_IMBALANCE',
  'E_LINT_TITLE_WRAPS',
  'E_LINT_REPEATED_LAYOUT',
  'E_LINT_HERO_STREAK',
  'E_LINT_NO_VISUAL',
  'E_LINT_EMOJI',
  'E_LINT_CENTRED_BODY',
  'E_LINT_PRESENTER_TEXT',
  'E_LINT_NOTES_TOO_LONG',
  'E_LINT_NOTES_PACE',
  'E_LINT_MOTION_NOT_REDUCED',
  'E_LINT_RESERVED_NAME',
  'E_LINT_CUSTOM_CODE',
  'E_LINT_EXTERNAL_URL',
  'E_LINT_CSP_MISSING',
  'E_LINT_BROWSER_UNAVAILABLE',
  'E_LINT_PAGE_FAILED',
] as const;

/** A code from the browser lint. */
export type BrowserLintCode = (typeof BROWSER_LINT_CODES)[number];

/** Codes of the extensibility features: trust, sanitizing, scoped CSS and layout templates. */
const EXTEND_CODES = [
  'E_SCHEMA_RESERVED_NAME',
  'E_SCHEMA_BACKGROUND_INVALID',
  'E_SCHEMA_DATA_INVALID',
  'E_TRUST_REQUIRED',
  'E_TRUST_CONFIRM_REQUIRED',
  'E_TRUST_HTML_TAG',
  'E_TRUST_HTML_ATTR',
  'E_TRUST_HTML_STYLE',
  'E_TRUST_HTML_LIMIT',
  'E_TRUST_CSS_REJECTED',
  'E_TRUST_CSS_LIMIT',
  'E_TRUST_FILE_IGNORED',
  'E_TRUST_CUSTOM_CODE',
  'E_TEMPLATE_SYNTAX',
  'E_TEMPLATE_LIMIT',
  'E_TEMPLATE_PARTIAL',
  'E_TEMPLATE_RESOURCE',
  'E_TEMPLATE_DATA',
  'E_TEMPLATE_UNKNOWN_LAYOUT',
  'E_RENDER_ANIM_UNKNOWN',
] as const;

/** Codes of charts, diagrams, inline icons, step highlighting and per-slide language. */
const VISUAL_CODES = [
  'E_SCHEMA_CHART_POINTS',
  'E_SCHEMA_CHART_VALUE',
  'E_SCHEMA_CHART_SHAPE',
  'E_SCHEMA_CHART_HIGHLIGHT',
  'E_SCHEMA_DIAGRAM_KIND',
  'E_SCHEMA_DIAGRAM_FORBIDDEN',
  'E_SCHEMA_DIAGRAM_TOO_BIG',
  'E_SCHEMA_HIGHLIGHT_SPEC',
  'E_SCHEMA_ICON_INVALID',
  'E_SCHEMA_LANG_INVALID',
  'E_RENDER_ICON_UNKNOWN',
  'E_RENDER_DIAGRAM_NO_RENDERER',
  'E_RENDER_DIAGRAM_FAILED',
  'E_RENDER_DIAGRAM_UNSAFE',
] as const;

/** Codes of the `.pnyx` files: marks, session, batch, settings, theme, template and layout. */
const FILE_CODES = [
  'E_FILE_NOT_JSON',
  'E_FILE_NOT_YAML',
  'E_FILE_HEADER_EXPECTED',
  'E_FILE_KIND_MISMATCH',
  'E_FILE_HEADER_MISSING',
  'E_FILE_KIND_UNKNOWN',
  'E_FILE_VERSION_UNSUPPORTED',
  'E_FILE_PAYLOAD_INVALID',
] as const;

/** Codes of the video and demo slides, the local video files and the network opt-in. */
const MEDIA_CODES = [
  'E_SCHEMA_VIDEO_SOURCE',
  'E_SCHEMA_VIDEO_FORMAT',
  'E_SCHEMA_VIDEO_ID',
  'E_SCHEMA_VIDEO_AUTOPLAY',
  'E_SCHEMA_VIDEO_RANGE',
  'E_SCHEMA_DEMO_TARGET',
  'E_SCHEMA_DEMO_URL',
  'E_SCHEMA_DEMO_EMBED_URL',
  'E_SCHEMA_DEMO_QR',
  'E_LINT_VIDEO_NO_POSTER',
  'E_LINT_VIDEO_AUTOPLAY_SOUND',
  'E_LINT_VIDEO_LONG',
  'E_LINT_DEMO_FRAMING_UNKNOWN',
  'E_RENDER_VIDEO_MISSING',
  'E_RENDER_VIDEO_INVALID',
  'E_RENDER_VIDEO_TOO_LARGE',
  'E_RENDER_VIDEO_UNUSED',
  'E_TRUST_NET_NOT_ACCEPTED',
  'E_TRUST_NET_ACCEPTED',
  'E_TRUST_NET_UNUSED',
  'E_TRUST_NET_HOST_INVALID',
  'E_TRUST_NET_CUSTOM_REFUSED',
  'E_TRUST_NET_CONFIG_IGNORED',
] as const;

/** Codes of layers, slide numbers, motion and flows. */
const DESIGN_CODES = [
  'E_SCHEMA_LAYER_IMAGE',
  'E_SCHEMA_LAYER_TYPE',
  'E_SCHEMA_SLIDE_NUMBER_FORMAT',
  'E_SCHEMA_STEPS_CYCLE_WORDS',
  'E_SCHEMA_STEPS_DRIVE',
  'E_SCHEMA_STEPS_TWO_DRIVERS',
  'E_RENDER_LAYER_UNSAFE',
  'E_RENDER_LAYER_STRONG',
] as const;

/** Codes of free mode, the owner's trust setting, and the `scene` slide type. */
const OPEN_CODES = [
  'E_TRUST_FREE_MODE',
  'E_TRUST_CAPPED',
  'E_TRUST_CONFIG_IGNORED',
  'E_SCHEMA_SCENE_REF',
  'E_SCHEMA_SCENE_DUPLICATE_ID',
  'E_SCHEMA_SCENE_ROUTE',
  'E_SCHEMA_SCENE_LAYOUT',
  'E_SCHEMA_SCENE_DRIVE',
  'E_SCHEMA_SCENE_STEP',
  'E_LINT_SCENE_OUTSIDE_CANVAS',
  'E_LINT_SCENE_NODE_OVERLAP',
  'E_LINT_SCENE_EDGE_CROSSES',
  'E_LINT_SCENE_LABEL_FIT',
  'E_LINT_SCENE_MOTION_DENSITY',
] as const;

/** Every code an issue can carry. Codes are stable API for agents; message texts may change. */
export const ISSUE_CODES = [
  // structure of deck.md
  'E_PARSE_SOURCE_TOO_LARGE',
  'E_PARSE_FRONTMATTER_MISSING',
  'E_PARSE_FRONTMATTER_UNCLOSED',
  'E_PARSE_YAML_SYNTAX',
  'E_PARSE_BLOCK_MISSING',
  'E_PARSE_BLOCK_UNCLOSED',
  'E_PARSE_BLOCK_NOT_MAPPING',
  'E_PARSE_TEXT_OUTSIDE_BLOCK',
  'E_PARSE_NOTES_DUPLICATE',
  'E_SCHEMA_NO_SLIDES',
  'E_SCHEMA_TOO_MANY_SLIDES',
  // schema
  'E_SCHEMA_REQUIRED',
  'E_SCHEMA_TYPE_MISMATCH',
  'E_SCHEMA_TEXT_TOO_LONG',
  'E_SCHEMA_TEXT_TOO_SHORT',
  'E_SCHEMA_TOO_MANY_ITEMS',
  'E_SCHEMA_TOO_FEW_ITEMS',
  'E_SCHEMA_OUT_OF_RANGE',
  'E_SCHEMA_UNKNOWN_FIELD',
  'E_SCHEMA_INVALID_VALUE',
  'E_SCHEMA_UNKNOWN_SLIDE_TYPE',
  'E_SCHEMA_INVALID_FORMAT',
  'E_SCHEMA_INVALID_SLUG',
  'E_SCHEMA_FORBIDDEN_CHARS',
  'E_SCHEMA_MULTILINE_NOT_ALLOWED',
  'E_SCHEMA_HTML_NOT_ALLOWED',
  'E_SCHEMA_UNSAFE_URL',
  'E_SCHEMA_UNSAFE_LINK',
  'E_SCHEMA_UNSAFE_PATH',
  'E_THEME_UNKNOWN',
  'E_SCHEMA_INVALID_COLOR',
  'E_SCHEMA_INVALID_FONT',
  'E_SCHEMA_INVALID_LENGTH',
  'E_SCHEMA_TABLE_ROW_WIDTH',
  'E_SCHEMA_TABLE_HIGHLIGHT_RANGE',
  'E_SCHEMA_CODE_TOO_MANY_LINES',
  'E_SCHEMA_CODE_LINE_TOO_LONG',
  'E_SCHEMA_HIGHLIGHT_OUT_OF_RANGE',
  'E_SCHEMA_DUPLICATE_KEY',
  'E_SCHEMA_SCHEMA_INVALID',
  'E_SCHEMA_TOO_MANY_WORDS',
  'E_SCHEMA_VERSION_INVALID',
  'E_SCHEMA_VERSION_UNSUPPORTED',
  'E_SCHEMA_CARDS_FOUR_WORDS',
  'E_SCHEMA_NOTES_RESERVED',
  // semantic warnings
  'E_LINT_MISSING_NOTES',
  'E_LINT_TIMING_MISMATCH',
  'E_LINT_DUPLICATE_ID',
  'E_LINT_EMPTY_TEXT',
  'E_LINT_PLACEHOLDER_TEXT',
  'E_LINT_NOTES_CUE_UNKNOWN',
  'E_LINT_NOTES_CUE_EMPTY',
  'E_LINT_NOTES_CUE_POINT_RANGE',
  'E_LINT_NOTES_TOO_MANY_CUES',
  // browser lint, measured in a rendered deck by @pnyx/lint
  ...BROWSER_LINT_CODES,
  // operations
  'E_OP_TOO_MANY',
  'E_OP_UNKNOWN_OPERATION',
  'E_OP_TARGET_NOT_FOUND',
  'E_OP_TYPE_CHANGE',
  'E_OP_POSITION_INVALID',
  'E_OP_ID_EXISTS',
  // templates
  'E_TEMPLATE_VAR_UNKNOWN',
  'E_TEMPLATE_VAR_MISSING',
  'E_TEMPLATE_VALUE_INVALID',
  'E_TEMPLATE_TOO_MANY',
  // rendering
  'E_RENDER_THEME_UNKNOWN',
  'E_RENDER_THEME_CONTRAST',
  'E_RENDER_FONT_MISSING',
  'E_RENDER_CYRILLIC_FONT',
  'E_RENDER_IMAGE_MISSING',
  'E_RENDER_IMAGE_INVALID',
  'E_RENDER_IMAGE_UNUSED',
  'E_RENDER_IMAGE_SMALL',
  'E_RENDER_QR_TOO_LONG',
  ...EXTEND_CODES,
  ...VISUAL_CODES,
  ...MEDIA_CODES,
  ...FILE_CODES,
  ...DESIGN_CODES,
  ...OPEN_CODES,
] as const;

/** Any code an issue can carry. */
export type IssueCode = (typeof ISSUE_CODES)[number];
/** A code of the extensibility features. */
export type ExtendCode = (typeof EXTEND_CODES)[number];
/** A code of charts, diagrams and icons. */
export type VisualCode = (typeof VISUAL_CODES)[number];
/** A code of the video and demo slides and the network opt-in. */
export type MediaCode = (typeof MEDIA_CODES)[number];
/** A code of layers, slide numbers, motion and flows. */
export type DesignCode = (typeof DESIGN_CODES)[number];
/** A code of free mode and the `scene` slide type. */
export type OpenCode = (typeof OPEN_CODES)[number];
/** A code of the `.pnyx` files. */
export type FileCode = (typeof FILE_CODES)[number];

/** Keys for the short change summaries that dry runs return. */
export const DIFF_KEYS = [
  'DIFF_ADD',
  'DIFF_UPDATE',
  'DIFF_MOVE',
  'DIFF_REMOVE',
  'DIFF_NOTES',
  'DIFF_THEME',
  'DIFF_META',
] as const;

type DiffKey = (typeof DIFF_KEYS)[number];
/** Any key the catalog has a message for. */
export type MessageKey = IssueCode | DiffKey;
