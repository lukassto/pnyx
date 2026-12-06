import { describe, expect, it } from 'vitest';
import { fill } from '../../src/messages/fill';

describe('fill', () => {
  it('replaces placeholders once and keeps unknown ones visible', () => {
    expect(fill('a {x} {y} {x}', { x: 1 })).toBe('a 1 {y} 1');
    expect(fill('{a}', { a: '{b}', b: 'no' })).toBe('{b}');
  });
  it('writes booleans and ignores names that only the prototype has', () => {
    expect(fill('{on}', { on: false })).toBe('false');
    expect(fill('{constructor}', {})).toBe('{constructor}');
  });
});
