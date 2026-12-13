import { describe, expect, it } from 'vitest';
import { createLiveActivity, createPlainActivity } from '../../src/term/live';
import { makeStyle, strip } from '../../src/term/style';
import { CLI_DEFAULTS } from '../../src/config/defaults';

/** A clock that only moves when the test says so, and a timer the test fires by hand. */
function rig(width = 40) {
  let t = 0;
  let tick: (() => void) | undefined;
  const writes: string[] = [];
  const live = createLiveActivity(
    {
      write: (x) => void writes.push(x),
      clock: {
        now: () => t,
        every: (_ms, fn) => {
          tick = fn;
          return () => {
            tick = undefined;
          };
        },
      },
      width: () => width,
    },
    makeStyle('mono'),
    false,
  );
  return {
    live,
    writes,
    advance(ms: number) {
      t += ms;
      tick?.();
    },
    ticking: () => tick !== undefined,
  };
}

describe('the live region', () => {
  it('shows no spinner for a step that ends before the delay', () => {
    const r = rig();
    r.live.step('build deck.md');
    r.live.stop();
    expect(r.writes.join('')).toBe('');
  });

  it('shows the step with a spinner and the time after the delay, and erases it at the end', () => {
    const r = rig();
    r.live.step('render slide 1 of 19');
    r.advance(CLI_DEFAULTS.term.spinnerDelayMs + 50);
    expect(strip(r.writes.at(-1) ?? '')).toMatch(/⠙ render slide 1 of 19 {2}200ms$/);
    expect(r.writes.join('')).toContain('\u001b[?25l');
    r.live.stop();
    expect(r.writes.at(-1)).toContain('\u001b[J');
    expect(r.writes.at(-1)).toContain('\u001b[?25h');
    expect(r.ticking()).toBe(false);
  });

  it('prints above the region and keeps the footer under everything, inside the width', () => {
    const r = rig(20);
    r.live.footer('q quit and a lot more words');
    r.live.print(['event']);
    const last = r.writes.at(-1) ?? '';
    expect(strip(last).endsWith('event\nq quit and a lot m…')).toBe(true);
    r.live.footer('');
    expect(r.writes.at(-1)).toContain('\u001b[J');
  });

  it('prints plain step lines without a terminal, and nothing when quiet', () => {
    const out: string[] = [];
    const plain = createPlainActivity(
      (x) => void out.push(x),
      () => 0,
      false,
      makeStyle('mono'),
    );
    plain.step('build deck.md');
    plain.warn('careful');
    expect(out).toEqual(['pnyx build deck.md\n', 'warning careful\n']);
    const quiet: string[] = [];
    createPlainActivity(
      (x) => void quiet.push(x),
      () => 0,
      true,
      makeStyle('mono'),
    ).step('x');
    expect(quiet).toEqual([]);
  });
});
