import { describe, expect, it } from 'vitest';
import { lookLabel } from '../../src/wizard/step-look';
import { make, press, screen, type } from './helpers';

const toLook = (over = {}) => press(make(over), 'return', 'return');

describe('lookLabel', () => {
  it('is empty for no answer', () => {
    expect(lookLabel(undefined)).toBe('');
  });
  it('names each kind of answer', () => {
    expect(lookLabel({ kind: 'surprise' })).toBe('Surprise me');
    expect(lookLabel({ kind: 'theme', value: 'clean-light' })).toBe('Clean light');
    expect(lookLabel({ kind: 'template', value: 'workshop' })).toBe('workshop (saved)');
    expect(lookLabel({ kind: 'text', value: 'calm' })).toBe('calm');
  });
  it('falls back to the raw value for an unknown theme', () => {
    expect(lookLabel({ kind: 'theme', value: 'gone' })).toBe('gone');
  });
});

describe('filtering the look list', () => {
  it('narrows the list by label, ignoring case, and picks the match', () => {
    const w = toLook();
    type(w, 'WARM');
    const s = screen(w);
    expect(s).toContain('filter WARM');
    expect(s).toContain('Warm editorial');
    expect(s).not.toContain('Surprise me');
    press(w, 'return');
    expect(screen(w)).toContain('Look     Warm editorial');
  });
  it('says so when nothing matches, and Enter then does nothing', () => {
    const w = toLook();
    type(w, 'zzz');
    expect(screen(w)).toContain('No match');
    press(w, 'return');
    expect(screen(w)).toContain('3/3');
  });
  it('backspace widens the filter again and resets the highlight', () => {
    const w = toLook();
    type(w, 'zzz');
    press(w, 'backspace', 'backspace', 'backspace');
    expect(screen(w)).toContain('Surprise me');
    expect(screen(w)).not.toMatch(/^ +filter /m);
  });
  it('treats j and k as letters once a filter is typed', () => {
    const w = toLook();
    type(w, 'cjk');
    expect(screen(w)).toContain('filter cjk');
  });
  it('ignores control characters when not typing text', () => {
    const w = toLook();
    press(w, '^x');
    expect(screen(w)).not.toMatch(/^ +filter /m);
  });
});

describe('coming back to the look step', () => {
  const back = (w: ReturnType<typeof make>) => press(w, 'escape');
  it('highlights the saved template that was chosen', () => {
    const w = toLook({ savedTemplates: () => ['alpha', 'workshop'] });
    type(w, 'workshop');
    press(w, 'return');
    back(w);
    expect(screen(w)).toMatch(/› workshop/);
  });
  it('highlights Surprise me after that was chosen', () => {
    const w = toLook();
    press(w, 'return');
    back(w);
    expect(screen(w)).toMatch(/› Surprise me/);
  });
  it('highlights the chosen theme, not just one of the same kind', () => {
    const w = toLook();
    press(w, 'down', 'down', 'return');
    back(w);
    expect(screen(w)).toMatch(/› Clean light/);
  });
  it('highlights Describe it myself and refills the earlier text', () => {
    const w = toLook();
    type(w, 'Describe');
    press(w, 'return');
    type(w, 'calm and warm');
    press(w, 'return');
    back(w);
    expect(screen(w)).toMatch(/› Describe it myself/);
    press(w, 'return');
    expect(screen(w)).toContain('calm and warm');
  });
});

describe('describing the look', () => {
  const describe_ = () => {
    const w = toLook();
    type(w, 'Describe');
    press(w, 'return');
    return w;
  };
  it('Escape returns to the list without an answer', () => {
    const w = describe_();
    type(w, 'abc');
    press(w, 'escape');
    expect(screen(w)).toContain('How should it look?  3/3');
    expect(screen(w)).toMatch(/› Describe it myself/);
  });
  it('clears the empty warning on the next key and trims the text', () => {
    const w = describe_();
    press(w, 'return');
    expect(screen(w)).toContain('Add a few words');
    type(w, '  hi  ');
    expect(screen(w)).not.toContain('Add a few words');
    press(w, 'return');
    expect(w.result().look).toEqual({ kind: 'text', value: 'hi' });
  });
  it('refuses a description of only spaces', () => {
    const w = describe_();
    type(w, '   ');
    press(w, 'return');
    expect(screen(w)).toContain('Add a few words');
  });
});
