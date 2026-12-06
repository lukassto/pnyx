import { describe, expect, it } from 'vitest';
import { clockText } from '../../src/logic/clock-text';

describe('clockText', () => {
  it('shows hours and minutes with two digits in local time', () => {
    const d = new Date(2026, 0, 2, 3, 4, 59);
    expect(clockText(d.getTime())).toBe('03:04');
    expect(clockText(new Date(2026, 5, 1, 23, 59).getTime())).toBe('23:59');
  });
});
