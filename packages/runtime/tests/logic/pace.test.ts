import { describe, expect, it } from 'vitest';
import { ledgerMove, newLedger, pacing } from '../../src/logic/pace';

const timings = [30, 60, 60, 30, 60];
const MIN = 60_000;

describe('pacing from time actually spent', () => {
  it('is quiet without any timing', () => {
    expect(pacing([0, 0], newLedger(2, 1, 0, false), 500_000).pace).toBe('none');
  });

  it('is on track while slides take their planned time', () => {
    let l = newLedger(5, 0, 0, false);
    l = ledgerMove(l, 1, 30_000);
    l = ledgerMove(l, 2, 90_000);
    expect(pacing(timings, l, 100_000)).toMatchObject({ pace: 'ontrack', skipped: 0 });
  });

  it('is ahead only by time really saved on slides left behind', () => {
    let l = newLedger(5, 0, 0, false);
    l = ledgerMove(l, 1, 10_000);
    l = ledgerMove(l, 2, 30_000);
    // Slides 1 and 2 were planned 90 s and took 30 s: 60 s ahead.
    expect(pacing(timings, l, 30_000)).toMatchObject({
      pace: 'ahead',
      cause: 'earlier-short',
      deltaSec: 60,
    });
  });

  it('does not call skipped slides a lead and counts them instead', () => {
    let l = newLedger(5, 0, 0, false);
    l = ledgerMove(l, 1, 30_000);
    // A jump from slide 2 to slide 5 skips slides 3 and 4, one minute of plan in total.
    l = ledgerMove(l, 4, 90_000);
    const p = pacing(timings, l, 100_000);
    expect(p.skipped).toBe(2);
    expect(p.pace).toBe('ontrack');
    expect(p.deltaSec).toBe(0);
  });

  it('names the cause when behind: this slide or earlier ones', () => {
    let l = newLedger(5, 0, 0, false);
    l = ledgerMove(l, 1, 30_000);
    expect(pacing(timings, l, 30_000 + 3 * MIN)).toMatchObject({
      pace: 'behind',
      cause: 'this-slide',
      deltaSec: 120,
    });
    l = ledgerMove(l, 2, 30_000 + 3 * MIN);
    expect(pacing(timings, l, 30_000 + 3 * MIN + 5_000)).toMatchObject({
      pace: 'behind',
      cause: 'earlier-long',
      deltaSec: 120,
    });
  });

  it('counts a slide the talk comes back to once, with all the time spent on it', () => {
    let l = newLedger(5, 0, 0, false);
    l = ledgerMove(l, 1, 30_000);
    l = ledgerMove(l, 0, 90_000);
    l = ledgerMove(l, 1, 120_000);
    expect(l.spent[0]).toBe(60);
    expect(l.spent[1]).toBe(60);
    // Slide 1 keeps the entry time of its last visit: build steps never reset the slide clock.
    expect(ledgerMove(l, 1, 500_000)).toBe(l);
  });

  it('treats slides before a page started watching as on plan, or as skipped at a fresh start', () => {
    const assumed = newLedger(5, 3, 200_000, true);
    expect(pacing(timings, assumed, 200_000)).toMatchObject({ skipped: 0, pace: 'ontrack' });
    const fresh = newLedger(5, 3, 0, false);
    expect(pacing(timings, fresh, 0)).toMatchObject({ skipped: 3 });
  });

  it('reports the slide clock and its plan', () => {
    const l = newLedger(5, 1, 10_000, false);
    expect(pacing(timings, l, 55_000)).toMatchObject({ slideSec: 45, plannedSec: 60 });
  });
});
