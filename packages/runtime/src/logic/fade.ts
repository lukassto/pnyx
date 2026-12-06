// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** The seconds after which a mark leaves the deck, from the `markFade` value, or null for never. */
export const fadeSec = (v: string): number | null => (v === 'off' ? null : Number(v));

/** Whether a mark first shown at `seenAt` is gone at `now`. */
export const faded = (seenAt: number, now: number, sec: number | null): boolean =>
  sec !== null && now - seenAt >= sec * 1000;

/**
 * Milliseconds until the next of the shown marks fades, or null when none will. The deck sets one
 * timer for this instead of one per mark.
 */
export function nextFade(
  seen: ReadonlyMap<string, number>,
  gone: ReadonlySet<string>,
  now: number,
  sec: number | null,
): number | null {
  if (sec === null) return null;
  let next: number | null = null;
  for (const [id, at] of seen) {
    if (gone.has(id)) continue;
    const left = Math.max(0, at + sec * 1000 - now);
    if (next === null || left < next) next = left;
  }
  return next;
}
