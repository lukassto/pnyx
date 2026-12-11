// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { MessageEntry } from './catalog';
import type { DesignCode, ExtendCode, MediaCode, MessageKey, OpenCode, VisualCode } from './codes';

/** Messages for one family of codes. Texts use `{name}` placeholders. */
export const SCHEMA_MESSAGES: Record<
  Exclude<
    Extract<MessageKey, `E_SCHEMA_${string}`>,
    ExtendCode | MediaCode | VisualCode | DesignCode | OpenCode
  >,
  MessageEntry
> = {
  E_SCHEMA_NO_SLIDES: {
    message: 'The deck has no slides.',
    fix: 'Add at least one "::: title" block.',
  },
  E_SCHEMA_TOO_MANY_SLIDES: {
    message: 'The deck has {count} slides, the limit is {max}.',
    fix: 'Remove or merge slides.',
  },
  E_SCHEMA_REQUIRED: { message: 'The field "{field}" is required.', fix: 'Add "{field}".' },
  E_SCHEMA_TYPE_MISMATCH: {
    message: 'The field "{field}" must be {expected}.',
    fix: 'Change the value to {expected}.{shape}',
  },
  E_SCHEMA_TEXT_TOO_LONG: {
    message: 'The text in "{field}" has {length} characters, the limit is {max}.',
    fix: 'Shorten it to {max} characters or move detail into the notes.',
  },
  E_SCHEMA_TEXT_TOO_SHORT: {
    message: 'The text in "{field}" is shorter than {min} characters.',
    fix: 'Write at least {min} characters.',
  },
  E_SCHEMA_TOO_MANY_ITEMS: {
    message: '"{field}" has {count} entries, the limit is {max}.',
    fix: 'Keep at most {max} entries or split the slide.',
  },
  E_SCHEMA_TOO_FEW_ITEMS: {
    message: '"{field}" has {count} entries, at least {min} are required.',
    fix: 'Add entries until there are {min}.',
  },
  E_SCHEMA_OUT_OF_RANGE: {
    message: 'The number in "{field}" must be {range}.',
    fix: 'Use a value that is {range}.',
  },
  E_SCHEMA_UNKNOWN_FIELD: {
    message: 'Unknown field "{key}" in "{field}".',
    fix: '{suggestion}',
  },
  E_SCHEMA_INVALID_VALUE: {
    message: 'The value of "{field}" must be one of {allowed}.',
    fix: 'Use one of {allowed}.',
  },
  E_SCHEMA_UNKNOWN_SLIDE_TYPE: {
    message: 'Unknown slide type "{type}".',
    fix: '{near}Use one of {allowed}.',
  },
  E_SCHEMA_INVALID_FORMAT: {
    message: 'The value of "{field}" has the wrong format.',
    fix: 'Check the format in the reference.',
  },
  E_SCHEMA_INVALID_SLUG: {
    message: 'The id in "{field}" must use lowercase letters, digits and hyphens.',
    fix: 'Use a slug such as "my-slide".',
  },
  E_SCHEMA_FORBIDDEN_CHARS: {
    message: 'The text in "{field}" contains control, invisible or bidirectional characters.',
    fix: 'Remove the hidden characters and retype the text.',
  },
  E_SCHEMA_MULTILINE_NOT_ALLOWED: {
    message: 'The text in "{field}" must be one line.',
    fix: 'Remove the line breaks.',
  },
  E_SCHEMA_HTML_NOT_ALLOWED: {
    message: 'The text in "{field}" contains HTML, which is not allowed.',
    fix: 'Use **bold**, *italic*, `code` or [text](https://example.org) instead.',
  },
  E_SCHEMA_UNSAFE_URL: {
    message: 'The URL in "{field}" is not allowed. Only https, mailto and relative links are.',
    fix: 'Use an https:// address.',
  },
  E_SCHEMA_UNSAFE_LINK: {
    message: 'The link target "{href}" in "{field}" is not allowed.',
    fix: 'Use an https:// address, a mailto: address or a relative path.',
  },
  E_SCHEMA_UNSAFE_PATH: {
    message: 'The file reference in "{field}" must be a relative path inside the deck folder.',
    fix: 'Use a path such as "images/shot.png" without "..", a scheme or a leading slash.',
  },
  E_SCHEMA_INVALID_COLOR: {
    message: 'The colour in "{field}" must be hex, rgb() or hsl().',
    fix: 'Use a value such as "#0a1122" or "rgb(10 17 34)".',
  },
  E_SCHEMA_INVALID_FONT: {
    message: 'The font name in "{field}" may only contain letters, digits, spaces and hyphens.',
    fix: 'Use a plain family name such as "Inter".',
  },
  E_SCHEMA_INVALID_LENGTH: {
    message: 'The length in "{field}" must be a number with rem, em or px.',
    fix: 'Use a value such as "0.75rem".',
  },
  E_SCHEMA_TABLE_ROW_WIDTH: {
    message: 'Row {row} has {count} cells but the table has {columns} columns.',
    fix: 'Give every row exactly {columns} cells.',
  },
  E_SCHEMA_TABLE_HIGHLIGHT_RANGE: {
    message: 'The highlighted column {index} does not exist.',
    fix: 'Use a column number from 1 to {columns}, or a list of up to two such numbers.',
  },
  E_SCHEMA_CODE_TOO_MANY_LINES: {
    message: 'The code has {count} lines, the limit is {max}.',
    fix: 'Show only the relevant lines.',
  },
  E_SCHEMA_CODE_LINE_TOO_LONG: {
    message: 'Line {line} of the code has {length} characters, the limit is {max}.',
    fix: 'Break the line or shorten it.',
  },
  E_SCHEMA_HIGHLIGHT_OUT_OF_RANGE: {
    message: 'Highlighted line {line} is outside the code ({count} lines).',
    fix: 'Use line numbers from 1 to {count}.',
  },
  E_SCHEMA_CALLOUT_LINES: {
    message:
      'The lines of a callout must be a line, a range or a list such as "6", "20-22" or "8,14".',
    fix: 'Write up to {max} lines or upward ranges, joined by commas.',
  },
  E_SCHEMA_CALLOUT_OUT_OF_RANGE: {
    message: 'Callout line {line} is outside the code ({count} lines).',
    fix: 'Use line numbers from 1 to {count}.',
  },
  E_SCHEMA_CODE_TOO_BIG: {
    message:
      'The code has {count} lines and its longest line has {longest} characters, which does not fit at a readable size.',
    fix: 'Keep to about {lines} lines of up to {length} characters, drop the caption or the callouts, or split the code over two slides.',
  },
  E_SCHEMA_DUPLICATE_KEY: { message: 'The key "{key}" appears twice.', fix: 'Remove one of them.' },
  E_SCHEMA_SCHEMA_INVALID: {
    message: 'The value in "{field}" is invalid: {detail}',
    fix: 'Check the reference.',
  },
  E_SCHEMA_TOO_MANY_WORDS: {
    message: 'The text in "{field}" has {count} words, the limit is {max}.',
    fix: 'Cut it to {max} words or move detail into the notes.',
  },
  E_SCHEMA_VERSION_INVALID: {
    message: 'schemaVersion must be a whole number of 1 or more.',
    fix: 'Set "schemaVersion: {current}".',
  },
  E_SCHEMA_VERSION_UNSUPPORTED: {
    message: 'The deck uses schemaVersion {found}, this pnyx reads up to {current}.',
    fix: 'Update pnyx to a newer version.',
  },
  E_SCHEMA_CARDS_FOUR_WORDS: {
    message:
      'Four to six cards are only allowed with at most {max} words in each body, card {card} has {count}.',
    fix: 'Use three cards or shorten every body to {max} words.',
  },
  E_SCHEMA_NOTES_RESERVED: {
    message: 'The notes contain a line that is only "---", which would end the slide.',
    fix: 'Remove the line or write it as "- - -".',
  },
};
