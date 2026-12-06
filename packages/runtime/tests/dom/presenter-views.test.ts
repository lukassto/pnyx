// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { bootNotes } from '../../src/notes/main';
import { bootDeck } from '../../src/deck/main';
import { FakeChannel } from '../helpers/fakes';
import { track, stopNow, $, $$, boot, url, useNotesPage } from '../helpers/presenter-page';
import { deckMarkup, key, makeEnv, notesMarkup } from '../helpers/page';

useNotesPage();

describe('views', () => {
  it('has a switcher with the current view pressed, and switches between presenter and split in place', () => {
    boot();
    expect($$('.pnx-switch .pnx-seg').map((b) => b.getAttribute('aria-pressed'))).toEqual([
      'false',
      'true',
      'false',
    ]);
    $$('.pnx-switch .pnx-seg')[2]!.click();
    expect($('.pnx-speaker').getAttribute('data-view')).toBe('split');
    expect(window.location.search).toContain('mode=split');
    key('v');
    expect(window.location.search).toContain('mode=deck');
  });
  it('remembers split for the next visit without a mode in the address', () => {
    const env = boot();
    $$('.pnx-switch .pnx-seg')[2]!.click();
    expect(env.storage.map.get('pnyx:view')).toBe('split');
    stopNow();
    FakeChannel.hubs.clear();
    url('/notes.html');
    const again = makeEnv(notesMarkup());
    again.storage.setItem('pnyx:view', 'split');
    track(bootNotes(again)!);
    expect($('.pnx-speaker').getAttribute('data-view')).toBe('split');
  });
  it('reads the tab from ?view=', () => {
    url('/notes.html?mode=presenter&view=marks');
    boot();
    expect($('.pnx-tab[data-tab="marks"]').getAttribute('aria-selected')).toBe('true');
    expect($('.pnx-pane-marks').hidden).toBe(false);
    expect($('.pnx-pane-notes').hidden).toBe(true);
  });
  it('switches tabs with Alt+digit and arrow keys', () => {
    boot();
    key('2', { altKey: true, code: 'Digit2' });
    expect($('.pnx-pane-marks').hidden).toBe(false);
    $('.pnx-tab[data-tab="marks"]').dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    expect($('.pnx-pane-slides').hidden).toBe(false);
  });
  it('hands a deck link on the speaker page to the deck file and keeps slide and step', () => {
    url('/notes.html?mode=deck&step=1');
    const env = makeEnv(notesMarkup(), { hash: '#s1' });
    const calls: string[] = [];
    (env.win.location as unknown as { replace: (u: string) => void }).replace = (u) =>
      void calls.push(u);
    expect(bootNotes(env)).toBeNull();
    expect(calls[0]).toMatch(/index\.html\?mode=deck&step=1#s1$/);
  });
  it('sends a presenter link on the deck page to the speaker file', () => {
    url('/index.html?mode=split');
    const env = makeEnv(deckMarkup(), { hash: '#s2' });
    const calls: string[] = [];
    (env.win.location as unknown as { replace: (u: string) => void }).replace = (u) =>
      void calls.push(u);
    expect(bootDeck(env, { print: false, isStatic: true, reduced: false })).toBeNull();
    expect(calls[0]).toMatch(/notes\.html\?mode=split#s2$/);
  });
  it('shows the switcher on the deck page and leaves the page for the speaker view with the state', () => {
    const env = makeEnv(deckMarkup());
    const calls: string[] = [];
    (env.win.location as unknown as { assign: (u: string) => void }).assign = (u) =>
      void calls.push(u);
    track(bootDeck(env, { print: false, isStatic: true, reduced: false })!.destroy);
    const buttons = $$('.pnx-controls .pnx-seg');
    expect(buttons.map((b) => b.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'false']);
    buttons[1]!.click();
    expect(calls[0]).toMatch(/notes\.html\?mode=presenter/);
    expect(env.storage.map.get('pnyx:testdeck:handoff')).toContain('"state"');
  });
  it('takes over the state a previous page left, only when it is fresh', () => {
    const first = makeEnv(deckMarkup());
    const calls: string[] = [];
    (first.win.location as unknown as { assign: (u: string) => void }).assign = (u) =>
      void calls.push(u);
    track(bootDeck(first, { print: false, isStatic: true, reduced: false })!.destroy);
    key('ArrowRight');
    key('ArrowRight');
    key('ArrowRight');
    $$('.pnx-controls .pnx-seg')[1]!.click();
    const handoff = first.storage.map.get('pnyx:testdeck:handoff')!;
    stopNow();
    FakeChannel.hubs.clear();
    url('/notes.html');
    const next = makeEnv(notesMarkup());
    next.storage.setItem('pnyx:testdeck:handoff', handoff);
    track(bootNotes(next)!);
    expect($('.pnx-caption-text').textContent).toContain('Now 2 /');
    expect(next.storage.map.has('pnyx:testdeck:handoff')).toBe(false);
    stopNow();
    FakeChannel.hubs.clear();
    const late = makeEnv(notesMarkup());
    late.storage.setItem('pnyx:testdeck:handoff', handoff);
    late.clock.advance(60_000);
    url('/notes.html');
    track(bootNotes(late)!);
    expect($('.pnx-caption-text').textContent).toContain('Now 1 /');
  });
});
