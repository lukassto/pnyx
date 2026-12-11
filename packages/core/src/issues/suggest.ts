// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Edit distance, small inputs only. */
function distance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    let previous = row[0] ?? 0;
    row[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const old = row[j] ?? 0;
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(old + 1, (row[j - 1] ?? 0) + 1, previous + cost);
      previous = old;
    }
  }
  return row[b.length] ?? 0;
}

/** Length of the shared start of two words. */
function sharedStart(a: string, b: string): number {
  let n = 0;
  while (n < a.length && n < b.length && a[n] === b[n]) n += 1;
  return n;
}

/** Shortenings such as `cols` for `columns` share the start, so they count as closer. */
const PREFIX_BONUS = 1.5;
const PREFIX_MIN = 3;

/** The candidate closest to `word`, when it is close enough to be a likely typo or shortening. */
export function closest(word: string, candidates: readonly string[]): string | undefined {
  let best: string | undefined;
  let bestScore = Math.max(2, Math.floor(word.length / 3)) + 1;
  const lower = word.toLowerCase();
  for (const candidate of candidates) {
    const other = candidate.toLowerCase();
    const bonus = sharedStart(lower, other) >= PREFIX_MIN ? PREFIX_BONUS : 0;
    const score = distance(lower, other) - bonus;
    if (score < bestScore) {
      best = candidate;
      bestScore = score;
    }
  }
  return best;
}

/** Field names that writers of other slide formats use, mapped to the names of this schema. */
const SYNONYMS: Readonly<Record<string, readonly string[]>> = {
  body: ['text'],
  content: ['text', 'items'],
  description: ['text'],
  desc: ['text'],
  heading: ['title'],
  header: ['title', 'columns'],
  headers: ['columns'],
  name: ['title', 'label'],
  bullets: ['items'],
  points: ['items'],
  speakerNotes: ['notes'],
  image: ['images'],
  src: ['images'],
};

/** A schema name for a key from another format, when one of its meanings is allowed here. */
export function synonym(word: string, candidates: readonly string[]): string | undefined {
  return SYNONYMS[word]?.find((name) => candidates.includes(name));
}
