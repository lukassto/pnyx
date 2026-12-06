import { describe, expect, it } from 'vitest';
import type { PacingResult } from '../../src/logic/pace';
import {
  paceCause,
  paceLead,
  planText,
  slideClockText,
  totalText,
} from '../../src/notes/timers-text';

const t = (key: string, vars?: Record<string, string | number>): string =>
  vars ? `${key}:${Object.values(vars).join(',')}` : key;

const pace = (over: Partial<PacingResult>): PacingResult => ({
  pace: 'ontrack',
  cause: 'none',
  deltaSec: 0,
  skipped: 0,
  slideSec: 5,
  plannedSec: 0,
  ...over,
});

describe('totalText', () => {
  it('says ready before the talk starts', () => {
    expect(totalText(t, { started: false, mode: 'both', planSec: 600, ms: 0 })).toBe('notes.ready');
  });

  it('shows the time left in remaining mode and a plus sign when over', () => {
    const p = { started: true, mode: 'remaining', planSec: 60 };
    expect(totalText(t, { ...p, ms: 30_000 })).toBe('00:30');
    expect(totalText(t, { ...p, ms: 90_000 })).toBe('+00:30');
  });

  it('shows elapsed time otherwise', () => {
    expect(totalText(t, { started: true, mode: 'elapsed', planSec: 60, ms: 5_000 })).toBe('00:05');
  });
});

describe('planText', () => {
  it('shows the plan only in both mode with a plan', () => {
    expect(planText(t, 'both', 120)).toBe('notes.total:02:00');
    expect(planText(t, 'both', 0)).toBe('');
    expect(planText(t, 'elapsed', 120)).toBe('');
  });
});

describe('slideClockText', () => {
  it('adds the plan when the slide has one', () => {
    expect(slideClockText(t, pace({ plannedSec: 30 }))).toBe('notes.slideOfPlan:00:05,00:30');
    expect(slideClockText(t, pace({}))).toBe('notes.slideOnly:00:05');
  });
});

describe('paceLead and paceCause', () => {
  it('names ahead, behind and on track, and is empty without a pace', () => {
    expect(paceLead(t, pace({ pace: 'ahead', deltaSec: 10 }))).toContain('notes.paceAhead');
    expect(paceLead(t, pace({ pace: 'behind', deltaSec: 10 }))).toContain('notes.paceBehind');
    expect(paceLead(t, pace({}))).toBe('notes.paceOn');
    expect(paceLead(t, pace({ pace: 'none' }))).toBe('');
  });

  it('falls back to the skipped note when no cause is known', () => {
    expect(paceCause(t, pace({}), 'skip')).toBe('notes.causeSkipped');
    expect(paceCause(t, pace({}), '')).toBe('');
    expect(paceCause(t, pace({ cause: 'earlier-short' }), 'skip')).toBe('notes.causeAhead');
  });
});
