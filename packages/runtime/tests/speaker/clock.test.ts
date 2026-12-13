import { describe, expect, it } from 'vitest';
import {
  formatDuration,
  parseDuration,
  planBudget,
  type BudgetInput,
} from '../../src/speaker/logic/budget';
import {
  type ClockInput,
  figuresOf,
  mmss,
  paceOf,
  plannedSec,
  remainingLevel,
  slideStateOf,
  tabPrefix,
} from '../../src/speaker/logic/clock';

const base: BudgetInput = {
  totalSec: 45 * 60,
  weights: [1, 1, 1, 1, 1, 1, 1, 1],
  cues: [null, 240, null, null, 480, null, null, null],
  overrides: {},
  useCues: true,
  mode: 'spread',
  slideDefault: 120,
  minSec: 15,
  stepSec: 5,
};

describe('time per slide', () => {
  it('reads and writes cue durations', () => {
    expect(parseDuration('4m')).toBe(240);
    expect(parseDuration('1m30s')).toBe(90);
    expect(parseDuration('45s')).toBe(45);
    expect(parseDuration('')).toBeNull();
    expect(parseDuration('4h')).toBeNull();
    expect(formatDuration(240)).toBe('4m');
    expect(formatDuration(45)).toBe('45s');
    expect(formatDuration(90)).toBe('1m30s');
  });

  it('lets a set value win over a cue, and spreads the rest of the talk', () => {
    const b = planBudget({ ...base, overrides: { 1: 60 } });
    expect(b.src.slice(0, 5)).toEqual(['auto', 'set', 'auto', 'auto', 'cue']);
    expect(b.sec[1]).toBe(60);
    expect(b.sec[4]).toBe(480);
    // (2700 - 540) / 6 = 360
    expect(b.sec[0]).toBe(360);
    expect(b.start[2]).toBe(420);
    expect(b.total).toBe(b.sec.reduce((a, s) => a + s, 0));
  });

  it('ignores cues when asked and never goes below the minimum', () => {
    const b = planBudget({ ...base, useCues: false, totalSec: 60 });
    expect(b.src.every((s) => s === 'auto')).toBe(true);
    expect(Math.min(...b.sec)).toBe(15);
  });

  it('spreads in proportion to the deck plan', () => {
    const b = planBudget({ ...base, cues: [], weights: [1, 3], totalSec: 400 });
    expect(b.sec).toEqual([100, 300]);
  });

  it('uses the default per slide in fixed mode', () => {
    const b = planBudget({ ...base, mode: 'fixed' });
    expect(b.sec).toEqual([120, 240, 120, 120, 480, 120, 120, 120]);
  });
});

const budget = planBudget({ ...base, cues: [], weights: [1, 1, 1, 1], totalSec: 400 });
const at = (o: Partial<ClockInput>): ClockInput => ({
  run: 'run',
  elapsed: 0,
  slideT: 0,
  spent: [0, null, null, null],
  idx: 0,
  budget,
  paceOn: true,
  tolerance: 15,
  ...o,
});

describe('timer figures and pace', () => {
  it('formats minutes and hours', () => {
    expect(mmss(65)).toBe('01:05');
    expect(mmss(-65)).toBe('01:05');
    expect(mmss(3725)).toBe('1:02:05');
  });

  it('counts the plan only for shown slides', () => {
    const c = at({ idx: 3, spent: [90, null, 100, 0], slideT: 30 });
    expect(plannedSec(c)).toBe(100 + 100 + 30);
  });

  it('says on track, ahead, behind and over', () => {
    expect(paceOf(at({ run: 'ready' })).p).toBe('none');
    expect(paceOf(at({ elapsed: 10, slideT: 10 })).p).toBe('ontrack');
    expect(paceOf(at({ elapsed: 50, slideT: 20 })).p).toBe('behind');
    const ahead = paceOf(at({ idx: 1, spent: [20, 0], elapsed: 20, slideT: 0 }));
    expect(ahead).toEqual({ p: 'ahead', d: -80 });
    expect(paceOf(at({ elapsed: 500 })).p).toBe('over');
    expect(paceOf(at({ elapsed: 500, paceOn: false })).p).toBe('none');
  });

  it('shows the slide against its budget', () => {
    expect(slideStateOf(at({ slideT: 50 }))).toEqual({ f: 0.5, p: 'ok', left: 50 });
    expect(slideStateOf(at({ slideT: 110 })).p).toBe('behind');
    expect(slideStateOf(at({ slideT: 130 })).p).toBe('over');
  });

  it('gives two figures for each display mode', () => {
    const clock = (ms: number) => `t${ms}`;
    const c = at({ elapsed: 100, slideT: 40 });
    expect(figuresOf(c, 'both', 0, clock)).toEqual([
      { v: '01:40', c: 'elapsed' },
      { v: '05:00', c: 'left', rem: true },
    ]);
    expect(figuresOf(at({ elapsed: 500 }), 'remaining', 0, clock)?.[0]).toEqual({
      v: '+01:40',
      c: 'over',
      rem: true,
    });
    expect(figuresOf(c, 'clock', 1000, clock)?.[1]).toEqual({ v: 't301000', c: 'ends' });
    expect(figuresOf(c, 'slide', 0, clock)?.map((f) => f.c)).toEqual(['slide', 'budget']);
    expect(figuresOf(c, 'plan', 0, clock)?.map((f) => f.c)).toEqual(['actual', 'plan']);
    expect(figuresOf(c, 'elapsed', 0, clock)?.[1].c).toBe('planned');
    expect(figuresOf(c, 'none', 0, clock)).toBeNull();
  });

  it('warns when time runs low and names the state in the tab', () => {
    expect(remainingLevel(at({ elapsed: 350 }), 60)).toBe('low');
    expect(remainingLevel(at({ elapsed: 350 }), 0)).toBe('');
    expect(remainingLevel(at({ elapsed: 450 }), 60)).toBe('over');
    expect(remainingLevel(at({ elapsed: 450, run: 'done' }), 60)).toBe('');
    expect(tabPrefix(at({ run: 'ready' }))?.key).toBe('ui.tab.ready');
    expect(tabPrefix(at({ run: 'pause', elapsed: 61 }))).toEqual({
      key: 'ui.tab.paused',
      values: { t: '01:01' },
    });
    expect(tabPrefix(at({ elapsed: 460 }))).toEqual({ key: 'ui.tab.over', values: { t: '01:00' } });
    expect(tabPrefix(at({ elapsed: 5 }))?.key).toBe('ui.tab.running');
    expect(tabPrefix(at({ run: 'done' }))?.key).toBe('ui.tab.done');
  });
});
