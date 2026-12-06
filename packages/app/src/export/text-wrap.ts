// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Width of a text in points at a font size. The adapter measures with the real font. */
export type Measure = (text: string, size: number, bold?: boolean) => number;

const ELLIPSIS = '…';

/** A word that is wider than a line is cut where it fits, so a long URL cannot run out of the page. */
function breakWord(word: string, width: number, size: number, measure: Measure): string[] {
  const parts: string[] = [];
  let part = '';
  for (const char of word) {
    if (part !== '' && measure(part + char, size) > width) {
      parts.push(part);
      part = '';
    }
    part += char;
  }
  return part === '' ? parts : [...parts, part];
}

/**
 * Greedy line breaking. Paragraphs split at line feeds and an empty paragraph stays as an empty
 * line. Works on code points, so Cyrillic and other scripts wrap like Latin text.
 */
export function wrapText(text: string, width: number, size: number, measure: Measure): string[] {
  const lines: string[] = [];
  for (const paragraph of text.replaceAll('\r\n', '\n').split('\n')) {
    const words = paragraph.split(/\s+/).filter((w) => w !== '');
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let line = '';
    for (const word of words) {
      const joined = line === '' ? word : `${line} ${word}`;
      if (measure(joined, size) <= width) {
        line = joined;
        continue;
      }
      if (line !== '') lines.push(line);
      const pieces = measure(word, size) <= width ? [word] : breakWord(word, width, size, measure);
      lines.push(...pieces.slice(0, -1));
      line = pieces.at(-1) ?? '';
    }
    lines.push(line);
  }
  return lines;
}

/** The text cut to a width with an ellipsis, or unchanged when it fits. */
export function fitText(text: string, width: number, size: number, measure: Measure): string {
  if (measure(text, size) <= width) return text;
  let cut = Array.from(text);
  while (cut.length > 0 && measure(cut.join('').trimEnd() + ELLIPSIS, size) > width)
    cut = cut.slice(0, -1);
  return cut.join('').trimEnd() + ELLIPSIS;
}
