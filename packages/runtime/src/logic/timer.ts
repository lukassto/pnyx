// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Synced timer register: running since `since` (epoch ms) on top of `baseMs`. */
export interface TimerState {
  readonly running: boolean;
  readonly baseMs: number;
  readonly since: number;
}

/** A talk starts with the timer ready, not running: it starts with the first forward step or on request. */
export const initialTimer = (now: number): TimerState => ({
  running: false,
  baseMs: 0,
  since: now,
});

/** Whether the timer ever ran since the last reset (paused counts, ready does not). */
export const timerStarted = (t: TimerState): boolean => t.running || t.baseMs > 0;

/** Milliseconds the timer has run, at `now`. */
export function elapsedMs(t: TimerState, now: number): number {
  return t.baseMs + (t.running ? Math.max(0, now - t.since) : 0);
}

export const pauseTimer = (t: TimerState, now: number): TimerState =>
  t.running ? { running: false, baseMs: elapsedMs(t, now), since: now } : t;

export const resumeTimer = (t: TimerState, now: number): TimerState =>
  t.running ? t : { running: true, baseMs: t.baseMs, since: now };

export const resetTimer = (now: number): TimerState => ({ running: false, baseMs: 0, since: now });

/** `mm:ss`, or `h:mm:ss` from one hour on. */
export function formatClock(ms: number): string {
  const total = Math.floor(Math.max(0, ms) / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const two = (n: number): string => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${two(m)}:${two(s)}` : `${two(m)}:${two(s)}`;
}

export const formatDelta = (sec: number): string => formatClock(sec * 1000);
