// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { $, boot, useNotesPage } from '../helpers/presenter-page';
import { key } from '../helpers/page';

useNotesPage();

/** Gives the notes body a size, as a browser would: 1000 px of text in a 300 px pane. */
function longNotes(): HTMLElement {
  const body = $('.pnx-notes-body');
  Object.defineProperty(body, 'scrollHeight', { configurable: true, value: 1000 });
  Object.defineProperty(body, 'clientHeight', { configurable: true, value: 300 });
  body.dispatchEvent(new Event('scroll'));
  return body;
}

describe('long notes', () => {
  it('say there is more below, and a click scrolls one page', () => {
    boot();
    const body = longNotes();
    const mark = $('.pnx-more-below');
    expect(mark.hidden).toBe(false);
    mark.click();
    expect(body.scrollTop).toBe(255);
  });
  it('are scrolled by Page Down before the next slide, and the deck moves on at the end', () => {
    boot();
    const body = longNotes();
    key('PageDown');
    expect(body.scrollTop).toBe(255);
    expect($('.pnx-stepno').textContent).toContain('0');
    body.scrollTop = 700;
    body.dispatchEvent(new Event('scroll'));
    expect($('.pnx-more-below').hidden).toBe(true);
    key('PageDown');
    expect($('.pnx-stepno').textContent).not.toContain('0 /');
  });
  it('are scrolled by Shift+Page keys with the setting on shift, and tell when at the end', () => {
    const env = boot();
    env.storage.map.set('pnyx:notes-scroll', 'shift');
    window.dispatchEvent(new StorageEvent('storage', { key: 'pnyx:notes-scroll' }));
    const body = longNotes();
    key('PageDown');
    expect(body.scrollTop).toBe(0);
    key('PageDown', { shiftKey: true });
    expect(body.scrollTop).toBe(255);
    key('PageUp', { shiftKey: true });
    key('PageUp', { shiftKey: true });
    expect($('.pnx-toast').textContent).toContain('End of the notes');
  });
});
