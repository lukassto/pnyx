// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { $, $$, boot, url, useNotesPage } from '../helpers/presenter-page';
import { key, notesMarkup } from '../helpers/page';

useNotesPage();

const root = (): HTMLElement => $('.pnx-speaker');
const html = (name: string): string | null => document.documentElement.getAttribute(name);
const stored = (env: { storage: { map: Map<string, string> } }): string[] =>
  [...env.storage.map.keys()].filter((k) => /layout|split|show|side|next-preview|font/.test(k));
const undo = (): void => $('.pnx-toast-action').click();
/** The two-column arrangements: the tests of the grid start from Balanced, for this load only. */
const classic = (): void => url('/notes.html?layout=balanced');
const withDeck = (presenter: unknown): string =>
  notesMarkup().replace('"v":1,', `"v":1,"presenter":${JSON.stringify(presenter)},`);

describe('arranging the speaker page', () => {
  it('keeps the notes size when a preset is chosen', () => {
    const env = boot();
    key('+');
    key('a');
    expect(env.storage.map.get('pnyx:font')).toBe('1.6');
    expect(root().style.getPropertyValue('--pnx-notes-size')).toBe('1.6rem');
  });

  it('leaves the columns to the stylesheet until something is changed', () => {
    classic();
    const env = boot();
    expect(root().style.getPropertyValue('--pnx-fr-main')).toBe('');
    expect(html('data-pnx-layout')).toBe('balanced');
    expect(html('data-pnx-side')).toBe('left');
    expect(stored(env)).toEqual([]);
  });

  it('cycles the presets with A, shows the width and offers undo that restores every value', () => {
    classic();
    const env = boot();
    key('a');
    expect(html('data-pnx-layout')).toBe('stage');
    expect(root().style.getPropertyValue('--pnx-fr-main')).toBe('35fr');
    expect(root().style.getPropertyValue('--pnx-sy')).toBe('20');
    expect($('.pnx-toast').textContent).toContain('Layout: Stage');
    undo();
    // The address only showed Balanced until the first change; undo gives back what is stored.
    expect(html('data-pnx-layout')).toBe('notes-first');
    expect(root().style.getPropertyValue('--pnx-fr-main')).toBe('');
    expect(env.storage.map.has('pnyx:split-x')).toBe(false);
  });

  it('swaps the side with Shift+A and turns the next slide off with N', () => {
    boot();
    key('A', { shiftKey: true });
    expect(html('data-pnx-side')).toBe('right');
    key('n');
    expect(html('data-pnx-next')).toBe('off');
    expect($('.pnx-toast').textContent).toContain('hidden');
    undo();
    expect(html('data-pnx-next')).toBe('on');
  });

  it('keeps one panel on: the last one cannot be switched off', () => {
    const env = boot();
    env.storage.map.set('pnyx:show-current', 'off');
    env.storage.map.set('pnyx:show-notes', 'off');
    window.dispatchEvent(new StorageEvent('storage', { key: null }));
    expect(html('data-pnx-next')).toBe('on');
    key('n');
    expect(html('data-pnx-next')).toBe('on');
    expect($('.pnx-toast').textContent).toContain('Keep at least one');
  });

  it('moves a splitter with the arrow keys without changing the slide', () => {
    classic();
    const env = boot();
    const bar = $('.pnx-split-x');
    expect(bar.getAttribute('role')).toBe('separator');
    bar.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(env.storage.map.get('pnyx:split-x')).toBe('70');
    expect(env.storage.map.get('pnyx:layout')).toBe('custom');
    expect($('.pnx-stepno').textContent).toContain('0');
    bar.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowLeft', shiftKey: true, bubbles: true }),
    );
    expect(env.storage.map.get('pnyx:split-x')).toBe('60');
    bar.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(env.storage.map.has('pnyx:split-x')).toBe(false);
    expect(env.storage.map.get('pnyx:layout')).toBe('balanced');
  });

  it('turns the arrow keys around when the preview sits on the right', () => {
    classic();
    const env = boot();
    key('A', { shiftKey: true });
    $('.pnx-split-x').dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    expect(env.storage.map.get('pnyx:split-x')).toBe('60');
  });

  it('resets the layout and offers undo, leaving the notes size alone', () => {
    classic();
    const env = boot();
    key('a');
    key('+');
    $$('.pnx-layouts button')
      .find((b) => b.textContent === 'Reset layout')!
      .click();
    expect(html('data-pnx-layout')).toBe('notes-first');
    expect(env.storage.map.has('pnyx:font')).toBe(true);
    undo();
    expect(html('data-pnx-layout')).toBe('stage');
  });

  it('applies the deck suggestion without storing it, and a stored choice beats it', () => {
    const env = boot(withDeck({ layout: 'notes', side: 'right', notesSize: 2 }));
    expect(html('data-pnx-layout')).toBe('notes');
    expect(html('data-pnx-side')).toBe('right');
    expect(root().style.getPropertyValue('--pnx-notes-size')).toBe('2rem');
    expect(stored(env)).toEqual([]);
  });

  it('prefers a stored value over the deck suggestion', () => {
    const env = boot(withDeck({ layout: 'notes' }));
    env.storage.map.set('pnyx:split-x', '55');
    window.dispatchEvent(new StorageEvent('storage', { key: 'pnyx:split-x' }));
    expect(root().style.getPropertyValue('--pnx-fr-main')).toBe('55fr');
    expect(root().style.getPropertyValue('--pnx-sy')).toBe('25');
    expect(html('data-pnx-layout')).toBe('custom');
  });

  it('shows ?layout= for this load only', () => {
    url('/notes.html?layout=next');
    const env = boot();
    expect(html('data-pnx-current')).toBe('off');
    expect(stored(env)).toEqual([]);
  });

  it('puts the layout rows into the settings and the export', () => {
    boot();
    $('button[aria-label="Settings"]').click();
    const heads = $$('.pnx-ssection h3').map((h) => h.textContent);
    expect(heads).toContain('Layout');
    const row = $$('.pnx-srow').find((r) => r.textContent.startsWith('Preview width'))!;
    const range = row.querySelector<HTMLInputElement>('input[type="range"]')!;
    range.value = '55';
    range.dispatchEvent(new Event('input'));
    expect(html('data-pnx-layout')).toBe('custom');
  });
});
