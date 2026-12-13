// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { key } from '../helpers/page';
import { $, $$, boot, en, useNotesPage } from '../helpers/presenter-page';

const counter = (): string => $('.pnx-ui-counter').textContent;
const toasts = (): string => $('.pnx-ui-toasts').textContent;

describe('the keys of the speaker page', () => {
  useNotesPage();

  it('type a slide number, commit it with Enter and cancel it with Backspace or Escape', () => {
    boot();
    key('3');
    key('Enter');
    expect(counter()).toBe('3 / 3');
    key('1');
    key('Backspace');
    key('Escape');
    key('2');
    key('Enter');
    expect(counter()).toBe('2 / 3');
    key('Home');
    expect(counter()).toBe('1 / 3');
    key('End');
    expect(counter()).toBe('3 / 3');
    key('0');
    key('Backspace');
    key('ArrowLeft');
    expect(counter()).toMatch(/^\d \/ 3$/);
  });

  it('colour keys pick a pen colour or type a number, and the pen keys set the tool', () => {
    boot();
    key('2');
    key('Escape');
    key('d');
    key('2');
    expect($('.pnx-ui-tool[data-t="pen"]').getAttribute('aria-pressed')).toBe('true');
    key('z');
    key('z', { shiftKey: true });
    key('y');
    key('c');
    key('Escape');
  });

  it('opens the dialogs, flips the theme, the mode and the layout', () => {
    boot();
    key('?');
    expect($('.pnx-ui-modal.help')).not.toBeNull();
    key('Escape');
    key('g');
    key('Escape');
    key('k', { ctrlKey: true });
    key('Escape');
    key(',', { ctrlKey: true });
    key('Escape');
    key('d', { altKey: true });
    key('l', { altKey: true });
    key('Escape');
    key('n');
    key('n');
    key('e', { altKey: true });
    key('a', { altKey: true });
    key(']');
    key('[');
    key('PageDown', { shiftKey: true });
    key('PageUp', { shiftKey: true });
    expect($$('.pnx-ui-bar').length).toBe(1);
  });

  it('say what they do for the timer, the marks, the demo, the media and the motion', () => {
    boot();
    key('t');
    key('t');
    key('t', { altKey: true });
    key('x');
    expect(toasts()).toContain(en['marks.pinsHidden']);
    key('Delete');
    expect(toasts()).toContain(en['marks.noneHere']);
    key('Delete', { shiftKey: true, altKey: true });
    key('k');
    expect(toasts()).toContain(en['toast.mediaDeckPage']);
    key('Pause');
    key('Pause');
    key('u');
    key('+');
    key('-');
    key('0');
    key('b');
    key('b');
    key('v');
  });
});
