// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { bootSpeaker as bootNotes } from '../../src/speaker/boot';
import { bootDeck } from '../../src/deck/main';

import { track, $$, url, useNotesPage } from '../helpers/presenter-page';
import { deckMarkup, makeEnv, notesMarkup } from '../helpers/page';

useNotesPage();

describe('views', () => {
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
});
