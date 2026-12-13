import { describe, expect, it } from 'vitest';
import { startFlowTicker } from '../../src/logic/flow-tick';
import { parseTransitionSpec } from '../../src/logic/transition';
import { fakeClock } from '../helpers/fakes';

function run(count: number, repeat: 'once' | 'loop', interval = 1000) {
  const clock = fakeClock();
  const seen: number[] = [];
  const ticker = startFlowTicker(clock, { count, interval, repeat }, (s) => seen.push(s));
  return { clock, seen, ticker };
}

describe('the light of a self-moving flow', () => {
  it('lights step 1 at once and moves one step per interval', () => {
    const { clock, seen } = run(3, 'once');
    expect(seen).toEqual([1]);
    clock.advance(999);
    expect(seen).toEqual([1]);
    clock.advance(1);
    expect(seen).toEqual([1, 2]);
    clock.advance(5000);
    expect(seen).toEqual([1, 2, 3]);
  });

  it('starts over after the last step with repeat: loop', () => {
    const { clock, seen } = run(3, 'loop');
    clock.advance(4000);
    expect(seen).toEqual([1, 2, 3, 1, 2]);
  });

  it('holds while paused and resumes with the rest of the step', () => {
    const { clock, seen, ticker } = run(4, 'once');
    clock.advance(600);
    ticker.pause('timer', true);
    clock.advance(10_000);
    expect(seen).toEqual([1]);
    ticker.pause('timer', false);
    clock.advance(399);
    expect(seen).toEqual([1]);
    clock.advance(1);
    expect(seen).toEqual([1, 2]);
  });

  it('keeps holding until every reason is gone', () => {
    const { clock, seen, ticker } = run(4, 'loop');
    ticker.pause('timer', true);
    ticker.pause('hidden', true);
    ticker.pause('timer', false);
    clock.advance(5000);
    expect(seen).toEqual([1]);
    ticker.pause('hidden', false);
    clock.advance(1000);
    expect(seen).toEqual([1, 2]);
  });

  it('puts the light out on stop and never moves again', () => {
    const { clock, seen, ticker } = run(3, 'loop');
    clock.advance(1000);
    ticker.stop();
    clock.advance(10_000);
    ticker.pause('timer', false);
    clock.advance(10_000);
    expect(seen).toEqual([1, 2, 0]);
  });

  it('survives a count of zero and a fractional count', () => {
    const { clock, seen } = run(0, 'loop');
    clock.advance(3000);
    expect(seen).toEqual([1, 1, 1, 1]);
    expect(run(2.7, 'once').seen).toEqual([1]);
  });
});

describe('directed transitions', () => {
  it('reads rise as the vertical slide and keeps slide horizontal', () => {
    expect(parseTransitionSpec('rise')).toEqual({ style: 'slide-y', flip: false });
    expect(parseTransitionSpec('slide')).toEqual({ style: 'slide', flip: false });
    expect(parseTransitionSpec('unknown')).toEqual({ style: 'fade', flip: false });
  });
});
