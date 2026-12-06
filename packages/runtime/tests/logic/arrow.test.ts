import { describe, expect, it } from 'vitest';
import { createThrottle, easeStep } from '../../src/logic/arrow';
import { fakeClock } from '../helpers/fakes';
import { normalise } from '../../src/logic/marks';

describe('normalising the pointer', () => {
  const stage = { left: 100, top: 50, width: 800, height: 450 };
  it('uses the stage rectangle and clamps outside points', () => {
    expect(normalise(stage, 500, 275)).toEqual([0.5, 0.5]);
    expect(normalise(stage, 0, 9999)).toEqual([0, 1]);
  });
});

describe('send throttle', () => {
  it('sends the first call at once, holds the next ones and sends only the newest at the end', () => {
    const clock = fakeClock();
    const sent: number[] = [];
    const t = createThrottle(clock, (n: number) => sent.push(n), 33);
    t.push(1);
    t.push(2);
    t.push(3);
    expect(sent).toEqual([1]);
    clock.advance(32);
    expect(sent).toEqual([1]);
    clock.advance(1);
    expect(sent).toEqual([1, 3]);
    clock.advance(100);
    t.push(4);
    expect(sent).toEqual([1, 3, 4]);
  });
  it('drops what waits on reset and sends the next call at once', () => {
    const clock = fakeClock();
    const sent: number[] = [];
    const t = createThrottle(clock, (n: number) => sent.push(n), 33);
    t.push(1);
    t.push(2);
    t.reset();
    clock.advance(100);
    expect(sent).toEqual([1]);
    t.push(5);
    expect(sent).toEqual([1, 5]);
  });
});

describe('easing', () => {
  const from = { x: 0, y: 0 };
  const to = { x: 1, y: 0.5 };
  it('moves towards the target without overshoot and settles', () => {
    let at = from;
    let settled = false;
    for (let i = 0; i < 200 && !settled; i++) {
      const step = easeStep(at, to, 16);
      expect(step.at.x).toBeGreaterThanOrEqual(at.x);
      expect(step.at.x).toBeLessThanOrEqual(1);
      at = step.at;
      settled = step.settled;
    }
    expect(settled).toBe(true);
    expect(at).toEqual(to);
  });
  it('covers about the same ground per second on any frame rate', () => {
    const run = (dt: number): number => {
      let at = from;
      for (let t = 0; t < 120; t += dt) at = easeStep(at, to, dt).at;
      return at.x;
    };
    expect(Math.abs(run(8) - run(16))).toBeLessThan(0.02);
  });
  it('lands on the target after a long stall, as when a hidden tab returns', () => {
    expect(easeStep(from, to, 60_000)).toEqual({ at: to, settled: true });
  });
  it('stays put with no time passed', () => {
    expect(easeStep(from, to, 0).at).toEqual(from);
  });
});
