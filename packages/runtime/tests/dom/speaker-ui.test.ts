// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { $, $$, boot, useNotesPage } from '../helpers/presenter-page';
import { key } from '../helpers/page';

useNotesPage();

const html = (name: string): string | null => document.documentElement.getAttribute(name);
const undo = (): void => $('.pnx-toast-action').click();
const type = (input: HTMLInputElement, text: string): void => {
  input.value = text;
  input.dispatchEvent(new Event('input'));
};
const enter = (input: HTMLElement): void =>
  void input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

describe('the bar', () => {
  it('keeps a few labelled controls and puts help, views and swap into the menu', () => {
    boot();
    const tips = $$('.pnx-bar [data-tip]').map(
      (b) => `${b.getAttribute('data-tip')} ${b.getAttribute('data-key') ?? ''}`,
    );
    expect(tips).toEqual(expect.arrayContaining(['Laser L', 'Layout ⇧L']));
    const labels = $$('.pnx-bar .pnx-bar-label').map((l) => l.textContent);
    expect(labels).toEqual(expect.arrayContaining(['Layout', 'Settings']));
    expect(document.querySelector('.pnx-bar button[aria-label="Keyboard help"]')).toBeNull();
    expect(document.querySelector('.pnx-ic-dots')).toBeNull();
    const items = $$('.pnx-layouts button').map((b) => b.textContent);
    expect(items).toEqual(
      expect.arrayContaining([
        'Swap the sides',
        'Restore all panels',
        'Open deck on second screen',
      ]),
    );
    for (const cls of ['pnx-bar-start', 'pnx-bar-mid', 'pnx-bar-end'])
      expect($('.pnx-bar').querySelector(`.${cls}`)).toBeTruthy();
  });
  it('mirrors the tool in hand and gives a marking tool in one click', () => {
    boot();
    $('.pnx-bar-tool[data-tool="pen"]').click();
    expect($('.pnx-bar-tool[data-tool="pen"]').getAttribute('aria-pressed')).toBe('true');
    expect($('.pnx-tools').getAttribute('data-tool')).toBe('pen');
  });
  it('names the slide in the tab title', () => {
    boot();
    expect(document.title).toMatch(/^● Presenter: .+ \(1\/\d+\)$/);
  });
});

describe('the mode switch', () => {
  it('starts in Notes first, flips with S and keeps the slide, the timer and the drawings', () => {
    const env = boot();
    expect(html('data-pnx-layout')).toBe('notes-first');
    expect($('.pnx-speaker').hasAttribute('data-pnx-docked')).toBe(true);
    key('ArrowRight');
    key('t');
    const caption = $('.pnx-caption-text').textContent;
    key('s');
    expect(html('data-pnx-layout')).toBe('mark');
    expect($('.pnx-mode-btn[data-mode="mark"]').getAttribute('aria-pressed')).toBe('true');
    expect($('.pnx-caption-text').textContent).toBe(caption);
    expect($('.pnx-toast').textContent).toContain('Press S to switch');
    key('s');
    expect(html('data-pnx-layout')).toBe('notes-first');
    expect(env.storage.map.has('pnyx:mode-mark-v1')).toBe(true);
  });
  it('remembers the notes size and the splitters of each mode', () => {
    const env = boot();
    key('+');
    key('+');
    key(']');
    const notesFirst = env.storage.map.get('pnyx:layout-tree-v1');
    expect(notesFirst).toContain('"ratio":33');
    key('s');
    key('-');
    expect(env.storage.map.has('pnyx:layout-tree-v1')).toBe(false);
    key('s');
    expect(env.storage.map.get('pnyx:font')).toBe('1.7');
    expect(env.storage.map.get('pnyx:layout-tree-v1')).toBe(notesFirst);
    key('s');
    expect(env.storage.map.get('pnyx:font')).toBe('1.6');
  });
  it('undoes a switch with the toast', () => {
    boot();
    key('s');
    undo();
    expect(html('data-pnx-layout')).toBe('notes-first');
  });
});

describe('the command palette', () => {
  it('opens with Ctrl+K, finds an action and runs it', () => {
    boot();
    key('k', { ctrlKey: true });
    const input = $<HTMLInputElement>('.pnx-palette-input');
    expect($('.pnx-palette').hidden).toBe(false);
    expect(document.activeElement).toBe(input);
    type(input, 'mark');
    expect($('.pnx-palette-item[aria-selected="true"] .pnx-palette-label').textContent).toBe(
      'Mark',
    );
    enter(input);
    expect($('.pnx-palette').hidden).toBe(true);
    expect(html('data-pnx-layout')).toBe('mark');
    key('k', { metaKey: true });
    expect($('.pnx-palette-item .pnx-palette-group').textContent).toBe('Recent');
  });
  it('moves a panel to an edge of the page as the keyboard way to dock, with undo', () => {
    const env = boot();
    key('k', { ctrlKey: true });
    const input = $<HTMLInputElement>('.pnx-palette-input');
    type(input, 'move notes left edge');
    enter(input);
    expect(html('data-pnx-layout')).toBe('custom');
    expect(env.storage.map.get('pnyx:layout-tree-v1')).toContain(
      '{"ratio":25,"node":{"area":["notes"]}}',
    );
    expect($('.pnx-dock .pnx-dframe').getAttribute('data-pnx-area')).toBe('notes');
    undo();
    expect(html('data-pnx-layout')).toBe('notes-first');
  });
});

describe('the settings drawer', () => {
  it('filters the rows as you type and says when nothing matches', () => {
    boot();
    $('button[aria-label="Settings"]').click();
    const search = $<HTMLInputElement>('.pnx-drawer-search');
    type(search, 'pin size');
    const shown = $$('.pnx-settings .pnx-srow').filter((r) => !r.hidden);
    expect(shown.map((r) => r.querySelector('.pnx-slabel')?.textContent)).toEqual(['Pin size']);
    type(search, 'zzzz');
    expect($('.pnx-settings .pnx-sempty').hidden).toBe(false);
    type(search, '');
    expect($$('.pnx-settings .pnx-srow').every((r) => !r.hidden)).toBe(true);
  });
  it('marks changed rows and resets a section with undo', () => {
    const env = boot();
    $('button[aria-label="Settings"]').click();
    const row = $$('.pnx-srow').find((r) => r.textContent.startsWith('Numbers on marks'))!;
    row.querySelector<HTMLElement>('[role="switch"]')!.click();
    expect(row.hasAttribute('data-changed')).toBe(true);
    const section = row.closest('.pnx-ssection')!;
    section.querySelector<HTMLElement>('.pnx-greset')!.click();
    expect(env.storage.map.has('pnyx:mark-numbers')).toBe(false);
    expect($('.pnx-toast').textContent).toContain('reset');
    undo();
    expect(env.storage.map.get('pnyx:mark-numbers')).toBe('off');
  });
  it('switches the skin of the speaker page', () => {
    boot();
    expect(html('data-pnx-skin')).toBe('calm');
    $('button[aria-label="Settings"]').click();
    $$('.pnx-settings .pnx-seg')
      .find((b) => b.textContent === 'High contrast')!
      .click();
    expect(html('data-pnx-skin')).toBe('contrast');
  });
});

describe('the cheat sheet', () => {
  it('filters the keys and lists the changed settings', () => {
    const env = boot();
    env.storage.map.set('pnyx:pin-size', 'large');
    key('?');
    const search = $<HTMLInputElement>('.pnx-sheet-input');
    expect($('.pnx-sheet').textContent).toContain('Changed settings');
    expect($('.pnx-sheet').textContent).toContain('Pin size: Large');
    type(search, 'palette');
    const rows = $$('.pnx-sheet-row').filter((r) => !r.hidden);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.textContent).toContain('Command palette');
  });
});
