// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { $, $$, boot, en, useNotesPage } from '../helpers/presenter-page';
import { key, notesMarkup } from '../helpers/page';

useNotesPage();

describe('settings', () => {
  const open = (): void => $('button[aria-label="Settings"]').click();
  it('opens a labelled panel, moves focus into it, and Escape returns focus to the gear', () => {
    boot();
    open();
    const panel = $('.pnx-settings');
    expect(panel.hidden).toBe(false);
    expect($('button[aria-label="Settings"]').getAttribute('aria-expanded')).toBe('true');
    expect(panel.contains(document.activeElement)).toBe(true);
    (document.activeElement as HTMLElement).dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    expect(panel.hidden).toBe(true);
    expect(document.activeElement).toBe($('button[aria-label="Settings"]'));
  });
  it('applies the notes font at once, persists it, resets it with undo', () => {
    const env = boot();
    open();
    const range = $<HTMLInputElement>('.pnx-settings input[type="range"]');
    range.value = '2';
    range.dispatchEvent(new Event('input'));
    expect(env.storage.map.get('pnyx:font')).toBe('2');
    expect($('.pnx-speaker').style.getPropertyValue('--pnx-notes-size')).toBe('2rem');
    const reset = $$('.pnx-reset').find((b) => !b.hidden)!;
    reset.click();
    expect(env.storage.map.has('pnyx:font')).toBe(false);
    expect($('.pnx-speaker').style.getPropertyValue('--pnx-notes-size')).toBe('1.5rem');
    $('.pnx-toast-action').click();
    expect(env.storage.map.get('pnyx:font')).toBe('2');
  });
  it('changes the timer display and hides the pacing hint', () => {
    boot();
    key('t');
    open();
    const seg = (label: string): HTMLElement =>
      $$('.pnx-settings .pnx-seg').find((b) => b.textContent === label)!;
    expect($('.pnx-plan').textContent).toContain('03:00');
    seg('Elapsed').click();
    expect($('.pnx-plan').textContent).toBe('');
    seg('Remaining').click();
    expect($('.pnx-total').textContent).toBe('03:00');
    const row = $$('.pnx-srow').find((r) => r.textContent.startsWith('Pacing hint'))!;
    const toggle = row.querySelector<HTMLElement>('[role="switch"]')!;
    expect(toggle.getAttribute('aria-checked')).toBe('true');
    toggle.click();
    expect(toggle.getAttribute('aria-checked')).toBe('false');
    expect($('.pnx-chip').hidden).toBe(true);
  });
  it('sets the appearance, theme variants only when the page has several, and the dark chrome', () => {
    boot();
    open();
    expect($$('.pnx-settings select')).toHaveLength(0);
    $$('.pnx-settings .pnx-seg')
      .find((b) => b.textContent === 'Dark')!
      .click();
    expect(document.documentElement.getAttribute('data-pnx-chrome')).toBe('dark');
    $$('.pnx-settings .pnx-seg')
      .find((b) => b.textContent === 'Auto')!
      .click();
    expect(document.documentElement.hasAttribute('data-pnx-chrome')).toBe(false);
  });
  it('offers a theme switch when the page carries variants', () => {
    const markup = notesMarkup().replace(
      '"v":1,',
      '"v":1,"variants":[{"id":"a","label":"Alpha"},{"id":"b","label":"Beta"}],',
    );
    boot(markup);
    open();
    const sel = $<HTMLSelectElement>('.pnx-settings select');
    sel.value = 'b';
    sel.dispatchEvent(new Event('change'));
    expect(document.documentElement.getAttribute('data-theme')).toBe('b');
  });
  it('follows a change made in another window and shows the sync status with the transport', () => {
    const env = boot();
    env.storage.setItem('pnyx:font', '2.2');
    window.dispatchEvent(new StorageEvent('storage', { key: 'pnyx:font' }));
    expect($('.pnx-speaker').style.getPropertyValue('--pnx-notes-size')).toBe('2.2rem');
    $('.pnx-status').click();
    expect($('.pnx-sync-panel').textContent).toContain(en['sync.broadcast']);
  });
  it('resets everything and brings it back with undo', () => {
    const env = boot();
    env.storage.setItem('pnyx:pacing', 'off');
    open();
    $$('.pnx-sfoot .pnx-link').at(-1)!.click();
    expect(env.storage.map.has('pnyx:pacing')).toBe(false);
    $('.pnx-toast-action').click();
    expect(env.storage.map.get('pnyx:pacing')).toBe('off');
  });
});
