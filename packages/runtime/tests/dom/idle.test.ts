// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { createIdleWatcher } from '../../src/deck/idle';
import type { Env } from '../../src/dom/env';
import { fakeClock } from '../helpers/fakes';

describe('createIdleWatcher', () => {
  const setup = (chromeMs: number | null, cursorMs: number | null) => {
    const clock = fakeClock();
    const calls: string[] = [];
    const chrome = {
      setIdle: (v: boolean) => calls.push(`idle:${v}`),
      setCursorIdle: (v: boolean) => calls.push(`cursor:${v}`),
    };
    const touch = createIdleWatcher({ clock } as unknown as Env, chrome, { chromeMs, cursorMs });
    return { clock, calls, touch };
  };

  it('shows the controls on activity and hides them after the rest', () => {
    const { clock, calls, touch } = setup(3000, 2000);
    touch();
    expect(calls).toEqual(['idle:false', 'cursor:false']);
    clock.advance(2000);
    expect(calls.at(-1)).toBe('cursor:true');
    clock.advance(1000);
    expect(calls.at(-1)).toBe('idle:true');
  });
  it('restarts the wait on each activity', () => {
    const { clock, calls, touch } = setup(3000, null);
    touch();
    clock.advance(2000);
    touch();
    clock.advance(2000);
    expect(calls).not.toContain('idle:true');
    clock.advance(1000);
    expect(calls).toContain('idle:true');
  });
  it('never hides what has a null delay', () => {
    const { clock, calls, touch } = setup(null, null);
    touch();
    clock.advance(60_000);
    expect(calls).toEqual(['idle:false', 'cursor:false']);
  });
});
