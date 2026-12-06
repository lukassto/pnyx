import { describe, expect, it } from 'vitest';
import { findToken } from '../../src/sync/token';
import type { Env } from '../../src/dom/env';

function env(hash: string, stored: string | null): { env: Env; stored: () => string | null } {
  let kept = stored;
  const win = {
    location: { hash },
    sessionStorage: {
      getItem: () => kept,
      setItem: (_k: string, v: string) => void (kept = v),
    },
  };
  // A page that asked the server for a token would fail here: there is no http port at all.
  return { env: { win } as unknown as Env, stored: () => kept };
}

describe('findToken', () => {
  it('prefers the fragment and keeps it for the tab', () => {
    const e = env('#token=abc', null);
    expect(findToken(e.env)).toBe('abc');
    expect(e.stored()).toBe('abc');
  });
  it('then the stored token', () => {
    expect(findToken(env('#intro', 'old').env)).toBe('old');
  });
  it('gives up without a token and never asks the server for one', () => {
    expect(findToken(env('', null).env)).toBeNull();
    expect(findToken(env('#intro', null).env)).toBeNull();
  });
});
