import { describe, expect, it } from 'vitest';
import { animates, motionFor } from '../../src/speaker/logic/motion';

describe('speaker motion semantics', () => {
  it('reads the product setting where on means reduce motion', () => {
    expect(animates('on', false)).toBe(false);
    expect(animates('off', true)).toBe(true);
    expect(animates('auto', true)).toBe(false);
    expect(animates('auto', false)).toBe(true);
  });

  it('writes the value that gives the asked behaviour', () => {
    for (const want of [true, false]) {
      expect(animates(motionFor(want), !want)).toBe(want);
    }
  });
});
