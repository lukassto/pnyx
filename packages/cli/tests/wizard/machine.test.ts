import { describe, expect, it } from 'vitest';
import { make, press, screen, type } from './helpers';

describe('step 1: title', () => {
  it('shows the grey example and lets Enter skip', () => {
    const w = make();
    const s = screen(w);
    expect(s).toContain('Talk title  1/3');
    expect(s).toContain('[Q]uarterly product review');
    expect(s).toContain('Enter to skip, the agent can name it');
    press(w, 'return');
    expect(screen(w)).toContain('What is it about?  2/3');
    expect(screen(w)).toContain('Title   left to the agent');
  });
  it('takes typed text, edits with backspace and the arrows', () => {
    const w = make();
    type(w, 'Rodmap');
    press(w, 'left', 'left', 'left', 'left');
    type(w, 'a');
    press(w, 'right', 'right', 'right', 'right', 'right', 'backspace');
    expect(screen(w)).toContain('Roadma[ ]');
    press(w, 'return');
    expect(screen(w)).toContain('Title   Roadma');
  });
  it('rejects a title over 80 characters and keeps what was typed', () => {
    const w = make();
    type(w, 'x'.repeat(81));
    press(w, 'return');
    expect(screen(w)).toContain('Keep the title under 80 characters.');
    expect(screen(w)).toContain('Talk title  1/3');
    press(w, 'backspace', 'return');
    expect(screen(w)).toContain('2/3');
  });
});

describe('step 2: about', () => {
  const toAbout = () => press(make(), 'return');
  it('has the question text and three grey examples', () => {
    const s = screen(toAbout());
    expect(s).toContain('What is it about?');
    expect(s).toContain('Tell me more, your wishes, whatever.');
    expect(s).toContain('[2]0 minutes for the product team');
    expect(s).toContain('Ctrl+J new line');
    expect(s).toContain('Ctrl+E editor');
  });
  it('sends on Enter, adds a line on Ctrl+J, and a trailing backslash continues', () => {
    const w = toAbout();
    type(w, 'one');
    press(w, 'enter');
    type(w, 'two\\');
    press(w, 'return');
    type(w, 'three');
    expect(screen(w)).toMatch(/one\n.*two\n.*three/);
    press(w, 'return');
    expect(w.result().request).toBe('one\ntwo\nthree');
    expect(screen(w)).toContain('About   one …');
  });
  it('asks the driver to open the editor and takes the text back', () => {
    const w = toAbout();
    type(w, 'draft');
    press(w, '^e');
    expect(w.request).toEqual({ kind: 'editor', text: 'draft' });
    w.setText('from the editor\nline 2\n');
    expect(w.request).toBeNull();
    press(w, 'return');
    expect(w.result().request).toBe('from the editor\nline 2');
  });
  it('goes back with Esc and Shift+Tab and keeps the answers', () => {
    const w = make();
    type(w, 'Talk');
    press(w, 'return');
    type(w, 'text');
    press(w, 'escape');
    expect(screen(w)).toContain('Talk[ ]');
    press(w, 'return', 'S-tab');
    expect(screen(w)).toContain('Talk');
    press(w, 'return');
    expect(screen(w)).toContain('text');
  });
});

describe('cancel', () => {
  it('Ctrl+C cancels with the plain message', () => {
    const w = make();
    press(w, '^c');
    expect(w.phase).toBe('cancelled');
    expect(screen(w)).toContain('Cancelled, nothing was written.');
  });
});
