// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** One entry of the command palette: something to run, with where it belongs and its key. */
export interface Command {
  /** Stable across loads, so recent entries survive a reload. */
  readonly id: string;
  readonly label: string;
  readonly group: string;
  readonly keys?: string;
  run(): void;
}

/** How many entries the palette remembers as recent. */
const RECENT_MAX = 8;

const fold = (s: string): string => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** How well one word of the query fits a text: the start beats the start of a word beats anywhere. 0 is no fit. */
function wordScore(text: string, word: string): number {
  const at = text.indexOf(word);
  if (at === -1) return 0;
  if (at === 0) return 3;
  return /[\s:(/-]/.test(text[at - 1] ?? '') ? 2 : 1;
}

/**
 * The commands that fit the query, best first. Every word of the query has to appear in the label
 * or the group. Recent commands come first while the query is empty and win ties otherwise.
 */
export function rankCommands(
  commands: readonly Command[],
  query: string,
  recent: readonly string[],
): Command[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  const recency = (id: string): number => {
    const at = recent.indexOf(id);
    return at === -1 ? 0 : (RECENT_MAX - at) / (RECENT_MAX * 2);
  };
  if (words.length === 0) {
    const byId = new Map(commands.map((c) => [c.id, c]));
    const first = recent.flatMap((id) => byId.get(id) ?? []);
    return [...first, ...commands.filter((c) => !recent.includes(c.id))];
  }
  const scored: { c: Command; score: number; i: number }[] = [];
  commands.forEach((c, i) => {
    const label = fold(c.label);
    const all = `${label} ${fold(c.group)}`;
    let score = 0;
    for (const w of words) {
      const s = Math.max(wordScore(label, w), wordScore(all, w) - 1, all.includes(w) ? 0.5 : 0);
      if (s === 0) return;
      score += s;
    }
    scored.push({ c, score: score + recency(c.id), i });
  });
  return scored.sort((a, b) => b.score - a.score || a.i - b.i).map((s) => s.c);
}

/** The recent list after running `id`: it moves to the front, and the list keeps `RECENT_MAX`. */
export const remember = (recent: readonly string[], id: string): string[] =>
  [id, ...recent.filter((r) => r !== id)].slice(0, RECENT_MAX);
