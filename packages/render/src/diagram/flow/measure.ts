// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Text sizes of a drawn flowchart, in px of the 1920 wide stage. */
export const FLOW_TEXT = { node: 28, group: 26, edge: 26, line: 1.22 } as const;

/** Widths as a share of the font size, for a typical sans serif. Render has no DOM to measure. */
const NARROW = /[iljft.,:;'|!()[\]\s]/;
const WIDE = /[mwMW@%]/;
const UPPER = /[A-Z0-9#&?]/;

/** Estimated width of `value` at `size` px. A mono face has one width for every glyph. */
export function textWidth(value: string, size: number, mono = false): number {
  if (mono) return value.length * size * 0.62;
  let units = 0;
  for (const ch of value)
    units += NARROW.test(ch) ? 0.3 : WIDE.test(ch) ? 0.86 : UPPER.test(ch) ? 0.66 : 0.54;
  // A small margin, so a label never touches its frame when the real face runs wider.
  return units * size * 1.06;
}

/** Breaks a label into at most three lines no wider than `max`. A long word keeps its own line. */
export function wrapLabel(label: string, size: number, max: number): string[] {
  const lines: string[] = [];
  let current = '';
  for (const word of label.split(' ')) {
    const next = current === '' ? word : `${current} ${word}`;
    if (current !== '' && textWidth(next, size) > max) {
      lines.push(current);
      current = word;
    } else current = next;
  }
  if (current !== '') lines.push(current);
  if (lines.length <= 3) return lines;
  return [...lines.slice(0, 2), lines.slice(2).join(' ')];
}
