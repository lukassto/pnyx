import { describe, expect, it } from 'vitest';
import { finishStroke, hitStroke, simplify, strokePath } from '../../src/logic/strokes';
import {
  elapsedMs,
  formatClock,
  initialTimer,
  pauseTimer,
  resetTimer,
  resumeTimer,
  timerStarted,
} from '../../src/logic/timer';

describe('timer', () => {
  it('starts ready, not running, and counts as started once it ran', () => {
    const t0 = initialTimer(1000);
    expect(t0.running).toBe(false);
    expect(timerStarted(t0)).toBe(false);
    expect(elapsedMs(t0, 99_000)).toBe(0);
    expect(timerStarted(resumeTimer(t0, 2000))).toBe(true);
    expect(timerStarted(pauseTimer(resumeTimer(t0, 2000), 5000))).toBe(true);
    expect(timerStarted(resetTimer(1))).toBe(false);
  });
  it('pauses and resumes without losing time', () => {
    const t0 = resumeTimer(initialTimer(1000), 1000);
    const paused = pauseTimer(t0, 6000);
    expect(elapsedMs(paused, 99_000)).toBe(5000);
    const again = resumeTimer(paused, 10_000);
    expect(elapsedMs(again, 12_000)).toBe(7000);
    expect(pauseTimer(paused, 7000)).toBe(paused);
    expect(resumeTimer(again, 1)).toBe(again);
  });
  it('resets', () => {
    expect(elapsedMs(resetTimer(5), 500)).toBe(0);
  });
  it('formats clocks', () => {
    expect(formatClock(0)).toBe('00:00');
    expect(formatClock(65_000)).toBe('01:05');
    expect(formatClock(3_725_000)).toBe('1:02:05');
    expect(formatClock(-5)).toBe('00:00');
  });
});

describe('strokes', () => {
  const line = Array.from({ length: 200 }, (_, i) => [i / 199, 0.5 + (i % 2) * 0.0001]).flat();
  it('simplifies a noisy straight line to its ends', () => {
    expect(simplify(line)).toEqual([line[0], line[1], line[398], line[399]]);
  });
  it('keeps corners', () => {
    expect(simplify([0, 0, 0.5, 0, 0.5, 0.5])).toEqual([0, 0, 0.5, 0, 0.5, 0.5]);
  });
  it('caps the point count and clamps coordinates', () => {
    const wild = Array.from({ length: 4000 }, (_, i) =>
      i % 2 === 0 ? i / 4000 : Math.sin(i) * 0.4 + 0.5,
    );
    expect(finishStroke(wild, 100).length / 2).toBeLessThanOrEqual(100);
    expect(finishStroke([-3, 9, Number.NaN, 0.5])).toEqual([0, 1, 0, 0.5]);
    expect(finishStroke([])).toEqual([0, 0]);
  });
  it('builds a path and detects hits', () => {
    expect(strokePath([0, 0, 0.5, 0.5, 1, 0], 100, 100)).toBe('M0 0Q50 50 75 25L100 0');
    expect(strokePath([0.5, 0.5], 100, 100)).toContain('M50 50');
    expect(strokePath([], 1, 1)).toBe('');
    expect(hitStroke([0, 0, 1, 0], 0.5, 0.01)).toBe(true);
    expect(hitStroke([0, 0, 1, 0], 0.5, 0.3)).toBe(false);
    expect(hitStroke([0.5, 0.5], 0.51, 0.5)).toBe(true);
  });
});
