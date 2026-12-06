// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/**
 * Characters that never belong in deck text: C0/C1 controls, soft hyphen, zero-width and
 * bidirectional controls, line and paragraph separators, BOM, interlinear annotation and the tag
 * block used to hide text. Tab and line breaks are handled separately because some fields allow them.
 * Written as escapes on purpose, so the source never contains invisible characters.
 */
const HIDDEN =
  // eslint-disable-next-line no-control-regex
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u00AD\u061C\u180E\u200B-\u200F\u2028\u2029\u202A-\u202E\u2060-\u206F\uFEFF\uFFF9-\uFFFB\u{E0000}-\u{E007F}]/u;

const LINE_BREAK = /[\n\r]/;

/** True when the text contains a control, invisible or bidirectional character (tab and newlines excluded). */
export function hasHiddenChars(text: string): boolean {
  return HIDDEN.test(text);
}

/** True when the text contains a line break. */
export function hasLineBreak(text: string): boolean {
  return LINE_BREAK.test(text);
}

/** True when the text contains a tab. */
export function hasTab(text: string): boolean {
  return text.includes('\t');
}
