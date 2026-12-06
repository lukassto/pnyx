import { describe, expect, it } from 'vitest';
import { type RevealState, type Side, createReveal, inCorner } from '../../src/logic/reveal';
import { fakeClock } from '../helpers/fakes';

const win = { width: 1000, height: 800 };
const cfg = { zonePct: 8, hideMs: 2500 };

const setup = (side: Side = 'left') => {
  const clock = fakeClock();
  const seen: RevealState[] = [];
  const reveal = createReveal(
    clock,
    () => ({ ...win, side }),
    cfg,
    (s) => seen.push(s),
  );
  return { clock, seen, reveal };
};

describe('inCorner', () => {
  const p = (x: number, y: number) => ({ x, y, ...win });
  it('hits the lower left corner by percent of the window', () => {
    expect(inCorner(p(0, 800), 8, 'left')).toBe(true);
    expect(inCorner(p(80, 736), 8, 'left')).toBe(true);
    expect(inCorner(p(81, 790), 8, 'left')).toBe(false);
    expect(inCorner(p(10, 735), 8, 'left')).toBe(false);
  });
  it('mirrors for the right corner', () => {
    expect(inCorner(p(1000, 800), 8, 'right')).toBe(true);
    expect(inCorner(p(920, 740), 8, 'right')).toBe(true);
    expect(inCorner(p(919, 790), 8, 'right')).toBe(false);
    expect(inCorner(p(10, 790), 8, 'right')).toBe(false);
  });
});

describe('createReveal', () => {
  it('stays hidden while the pointer is elsewhere', () => {
    const { clock, seen, reveal } = setup();
    reveal.move(500, 400);
    clock.advance(10_000);
    expect(seen).toEqual([]);
  });
  it('shows the handle in the corner and hides it after the wait', () => {
    const { clock, seen, reveal } = setup();
    reveal.move(20, 780);
    expect(seen).toEqual(['handle']);
    clock.advance(2499);
    expect(seen).toEqual(['handle']);
    clock.advance(1);
    expect(seen).toEqual(['handle', 'hidden']);
  });
  it('restarts the wait while the pointer keeps moving in the corner', () => {
    const { clock, seen, reveal } = setup();
    reveal.move(20, 780);
    clock.advance(2000);
    reveal.move(30, 780);
    clock.advance(2000);
    expect(seen).toEqual(['handle']);
    clock.advance(500);
    expect(seen).toEqual(['handle', 'hidden']);
  });
  it('opens on hover and keeps open while held, then hides after the wait', () => {
    const { clock, seen, reveal } = setup();
    reveal.move(20, 780);
    reveal.hold('hover', true);
    reveal.move(500, 400);
    clock.advance(60_000);
    expect(seen).toEqual(['handle', 'open']);
    reveal.hold('hover', false);
    clock.advance(2500);
    expect(seen).toEqual(['handle', 'open', 'hidden']);
  });
  it('hides after the pointer left the window', () => {
    const { clock, seen, reveal } = setup();
    reveal.hold('hover', true);
    reveal.hold('hover', false);
    reveal.leave();
    clock.advance(2500);
    expect(seen).toEqual(['open', 'hidden']);
  });
  it('keyboard focus reveals the controls and keeps them until focus leaves', () => {
    const { clock, seen, reveal } = setup();
    reveal.hold('focus', true);
    reveal.hold('hover', true);
    reveal.hold('hover', false);
    clock.advance(60_000);
    expect(seen).toEqual(['open']);
    reveal.hold('focus', false);
    clock.advance(2500);
    expect(seen).toEqual(['open', 'hidden']);
  });
  it('toggles on a touch tap in the corner and ignores taps elsewhere', () => {
    const { clock, seen, reveal } = setup('right');
    expect(reveal.tap(500, 400)).toBe(false);
    expect(reveal.tap(990, 790)).toBe(true);
    expect(seen).toEqual(['open']);
    expect(reveal.tap(990, 790)).toBe(true);
    expect(seen).toEqual(['open', 'hidden']);
    reveal.tap(990, 790);
    clock.advance(2500);
    expect(seen).toEqual(['open', 'hidden', 'open', 'hidden']);
  });
});
