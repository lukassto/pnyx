import { describe, expect, it } from 'vitest';
import { viewTransitionAllowed } from '../../src/logic/transition';

const base = { framed: false, visibility: 'visible', supported: true };

describe('viewTransitionAllowed', () => {
  it('allows a visible top-level page that supports the API', () => {
    expect(viewTransitionAllowed(base)).toBe(true);
  });

  it.each([
    ['framed', { framed: true }],
    ['hidden', { visibility: 'hidden' }],
    ['unsupported', { supported: false }],
  ])('refuses a %s page, so the CSS fade is used', (_name, patch) => {
    expect(viewTransitionAllowed({ ...base, ...patch })).toBe(false);
  });
});
