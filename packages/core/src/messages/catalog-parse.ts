// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { MessageEntry } from './catalog';
import type { MessageKey } from './codes';

/** Messages for one family of codes. Texts use `{name}` placeholders. */
export const PARSE_MESSAGES: Record<Extract<MessageKey, `E_PARSE_${string}`>, MessageEntry> = {
  E_PARSE_SOURCE_TOO_LARGE: {
    message: 'The deck source is {size} bytes, the limit is {max}.',
    fix: 'Split the deck or remove large inline content.',
  },
  E_PARSE_FRONTMATTER_MISSING: {
    message: 'The deck must start with a frontmatter block between two --- lines.',
    fix: 'Add "---", "title: Your title", "---" at the top of the file.',
  },
  E_PARSE_FRONTMATTER_UNCLOSED: {
    message: 'The frontmatter block that starts on line {line} has no closing --- line.',
    fix: 'Add a --- line after the last frontmatter field.',
  },
  E_PARSE_YAML_SYNTAX: {
    message: 'YAML error: {detail}',
    fix: 'Check indentation and quote values that contain a colon.',
  },
  E_PARSE_BLOCK_MISSING: {
    message: 'Slide {slide} has no block that starts with "::: <type>".',
    fix: 'Start the slide with a line such as "::: title" and close it with ":::".',
  },
  E_PARSE_BLOCK_UNCLOSED: {
    message: 'The "::: {type}" block has no closing ::: line.',
    fix: 'Add a line with only ::: after the last field.',
  },
  E_PARSE_BLOCK_NOT_MAPPING: {
    message: 'The body of a "::: {type}" block must be a YAML mapping of field names to values.',
    fix: 'Write fields as "name: value" lines.',
  },
  E_PARSE_TEXT_OUTSIDE_BLOCK: {
    message: 'Text outside the slide block must be a "Notes:" section, found "{text}".',
    fix: 'Move the text under a line that says "Notes:" or into the block.',
  },
  E_PARSE_NOTES_DUPLICATE: {
    message: 'Notes are given twice, in the block and in a "Notes:" section.',
    fix: 'Keep only the "Notes:" section.',
  },
};
