import { describe, expect, it } from 'vitest';
import { cleanStyle } from '../../src/sanitize/values';

describe('cleanStyle', () => {
  it('keeps allowed declarations and normalises the property case and spacing', () => {
    const r = cleanStyle('Color: red ; WIDTH : 10px');
    expect(r.value).toBe('color:red;width:10px');
    expect(r.reasons).toEqual([]);
  });
  it('allows --pnx- custom properties, author ones with a number only, and refuses the rest', () => {
    expect(cleanStyle('--pnx-gap: 4px').value).toBe('--pnx-gap:4px');
    expect(cleanStyle('--other: 1').value).toBe('--other:1');
    const r = cleanStyle('--other: red; --pnx-: 1');
    expect(r.value).toBe('');
    expect(r.reasons).toHaveLength(2);
  });
  it('names a property that is not allowed or has no colon', () => {
    const r = cleanStyle('position: fixed; color');
    expect(r.value).toBe('');
    expect(r.reasons).toEqual([
      'position: position takes static, relative, absolute or sticky',
      'property color is not allowed',
    ]);
  });
  it('refuses url(), escapes, comments, braces, semicolon tricks and long values', () => {
    for (const v of [
      'background: url(https://x.example/a.png)',
      'background: url(#a)',
      'color: red\\0',
      'color: red}body{x',
      "color: 'red'",
      `color: ${'a'.repeat(201)}`,
    ]) {
      const r = cleanStyle(v);
      expect(r.value, v).toBe('');
      expect(r.reasons, v).toHaveLength(1);
    }
  });
  it('allows the safe functions and refuses unknown ones, any case', () => {
    expect(cleanStyle('width: calc(100% - 4px)').value).toBe('width:calc(100% - 4px)');
    expect(cleanStyle('transform: ROTATE(5)').value).toBe('transform:ROTATE(5)');
    expect(cleanStyle('background: linear-gradient(red, blue)').value).toContain('linear-gradient');
    const bad = cleanStyle('width: expression(1)');
    expect(bad.reasons[0]).toBe('width: function expression() is not allowed');
    expect(cleanStyle('width: attr(x)').reasons[0]).toContain('attr()');
  });
  it('requires var() to name a custom property', () => {
    expect(cleanStyle('color: var(--pnx-accent)').value).toBe('color:var(--pnx-accent)');
    expect(cleanStyle('color: var(accent)').reasons[0]).toBe(
      'color: var() takes a custom property',
    );
  });
  it('ignores empty declarations and stops at the declaration limit', () => {
    expect(cleanStyle(';;color:red;;').value).toBe('color:red');
    const many = Array.from({ length: 30 }, () => 'color:red').join(';');
    expect(cleanStyle(many).value.split(';')).toHaveLength(24);
  });
  it('keeps what is good when something else in the same style is refused', () => {
    const r = cleanStyle('color: red; position: fixed; width: 10px');
    expect(r.value).toBe('color:red;width:10px');
    expect(r.reasons).toHaveLength(1);
  });
});
