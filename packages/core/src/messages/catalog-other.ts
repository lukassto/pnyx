// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { MessageEntry } from './catalog';
import type {
  BrowserLintCode,
  DesignCode,
  ExtendCode,
  FileCode,
  MediaCode,
  MessageKey,
  OpenCode,
  VisualCode,
} from './codes';

/** Messages for one family of codes. Texts use `{name}` placeholders. */
export const OTHER_MESSAGES: Record<
  Exclude<
    MessageKey,
    | `E_PARSE_${string}`
    | `E_SCHEMA_${string}`
    | BrowserLintCode
    | ExtendCode
    | FileCode
    | MediaCode
    | OpenCode
    | VisualCode
    | DesignCode
  >,
  MessageEntry
> = {
  E_LINT_MISSING_NOTES: {
    message: 'Slide {slide} has no speaker notes.',
    fix: 'Add a "Notes:" section with what you will say.',
  },
  E_LINT_TIMING_MISMATCH: {
    message: 'Slide timings add up to {total} s, the planned duration is {planned} s.',
    fix: 'Adjust the slide timings or the duration.',
  },
  E_LINT_DUPLICATE_ID: {
    message: 'The id "{id}" is used by more than one slide.',
    fix: 'Give each slide its own id.',
  },
  E_LINT_EMPTY_TEXT: {
    message: 'The text in "{field}" renders as nothing.',
    fix: 'Write some text or remove the field.',
  },
  E_THEME_UNKNOWN: {
    message: 'Theme not found: "{name}" in "{field}". Built-in themes: {themes}.',
    fix: 'Use one of the built-in themes, or the path of a theme.pnyx file such as "themes/mine/theme.pnyx".',
  },
  E_LINT_PLACEHOLDER_TEXT: {
    message: 'The text in "{field}" is still a placeholder: "{phrase}".',
    fix: 'Replace it with the real text, or remove the slide.',
  },
  E_LINT_NOTES_CUE_UNKNOWN: {
    message:
      'Line {line} of the notes of slide {slide} starts with "[{word}]", which is not a cue. It stays plain text.',
    fix: 'Use one of {allowed}, with the argument that cue takes, or start the line with other text.',
  },
  E_LINT_NOTES_CUE_EMPTY: {
    message: 'The "[{word}]" cue in line {line} of the notes of slide {slide} has no text.',
    fix: 'Write what to do, ask or point at after the cue.',
  },
  E_LINT_NOTES_CUE_POINT_RANGE: {
    message:
      'The "[point {item}]" cue in the notes of slide {slide} names an item the slide does not have. It lists {count}.',
    fix: 'Use an item number from 1 to {count}, or remove the cue.',
  },
  E_LINT_NOTES_TOO_MANY_CUES: {
    message: 'The notes of slide {slide} hold {count} cues, more than {max}.',
    fix: 'Keep the cues that matter and write the rest as plain notes.',
  },
  E_OP_TOO_MANY: {
    message: 'The batch has {count} operations, the limit is {max}.',
    fix: 'Send several smaller batches.',
  },
  E_OP_UNKNOWN_OPERATION: {
    message: 'Unknown operation "{type}".',
    fix: 'Use one of {allowed}.',
  },
  E_OP_TARGET_NOT_FOUND: {
    message: 'No slide matches "{target}". Known ids: {ids}.',
    fix: 'Use a slide id or a slide number from 1 to {count}.',
  },
  E_OP_TYPE_CHANGE: {
    message: 'A slide of type "{from}" cannot become "{to}" through an update.',
    fix: 'Remove the slide and add a new one.',
  },
  E_OP_POSITION_INVALID: {
    message: 'The position "{position}" is outside the deck of {count} slides.',
    fix: 'Use a position from 1 to {max}.',
  },
  E_OP_ID_EXISTS: {
    message: 'A slide with the id "{id}" already exists.',
    fix: 'Choose another id or omit it.',
  },
  E_TEMPLATE_VAR_UNKNOWN: {
    message: 'The placeholder "{name}" is not declared by the template.',
    fix: 'Declare it under "variables" or remove it.',
  },
  E_TEMPLATE_VAR_MISSING: {
    message: 'The variable "{name}" has no value.',
    fix: 'Provide a value for "{name}".',
  },
  E_TEMPLATE_VALUE_INVALID: {
    message: 'The value for "{name}" is invalid: {detail}',
    fix: 'Provide a value that matches the variable type.',
  },
  E_TEMPLATE_TOO_MANY: {
    message: 'The template has {count} placeholders, the limit is {max}.',
    fix: 'Reduce the number of placeholders.',
  },
  E_RENDER_THEME_UNKNOWN: {
    message: 'The theme "{theme}" is not a built-in theme.',
    fix: 'Use one of {allowed} or pass a validated theme file.',
  },
  E_RENDER_THEME_CONTRAST: {
    message: 'The colours {pair} have a contrast of {ratio}:1, the minimum is {min}:1.',
    fix: 'Pick a lighter or darker value for one of the two colours.',
  },
  E_RENDER_FONT_MISSING: {
    message: 'The font file "{src}" of the theme was not provided.',
    fix: 'Add the file to the assets or remove it from fontFiles.',
  },
  E_RENDER_CYRILLIC_FONT: {
    message:
      'The text contains Cyrillic letters and the font "{family}" has none, so "{fallback}" is used.',
    fix: 'Choose a theme with Cyrillic support or accept the fallback font.',
  },
  E_RENDER_IMAGE_MISSING: {
    message: 'The image "{src}" was not provided.',
    fix: 'Put the file in the deck folder at that path.',
  },
  E_RENDER_IMAGE_INVALID: {
    message: 'The image "{src}" is not a supported image: {detail}',
    fix: 'Use a PNG, JPEG, WebP, GIF or SVG file under {max} MB.',
  },
  E_RENDER_IMAGE_UNUSED: {
    message: 'The file "{src}" is not used by any slide.',
    fix: 'Remove the file or reference it from an image slide.',
  },
  E_RENDER_IMAGE_SMALL: {
    message: 'The image "{src}" is {width} px wide, at least {min} px looks sharp on a projector.',
    fix: 'Use a larger image.',
  },
  E_RENDER_QR_TOO_LONG: {
    message: 'The address is {length} bytes long, a QR code holds at most {max}.',
    fix: 'Use a shorter address, for example a redirect.',
  },
  DIFF_ADD: { message: 'Add slide "{id}" ({type}) at position {position}.' },
  DIFF_UPDATE: { message: 'Update slide "{id}": {fields}.' },
  DIFF_MOVE: { message: 'Move slide "{id}" from position {from} to {to}.' },
  DIFF_REMOVE: { message: 'Remove slide "{id}".' },
  DIFF_NOTES: { message: 'Set the notes of slide "{id}".' },
  DIFF_THEME: { message: 'Set the theme to "{theme}".' },
  DIFF_META: { message: 'Update deck settings: {fields}.' },
};
