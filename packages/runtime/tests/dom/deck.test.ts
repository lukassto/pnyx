// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { bootDeck } from '../../src/deck/main';
import { bootNotes } from '../../src/notes/main';
import { FakeChannel } from '../helpers/fakes';
import { deckMarkup, key, makeEnv, notesMarkup } from '../helpers/page';

const active = (): string => document.querySelector('.pnx-slide.is-active h2')?.textContent ?? '';
const mode = { print: false, isStatic: true, reduced: false };

let stop: (() => void) | null = null;
beforeEach(() => FakeChannel.hubs.clear());
afterEach(() => {
  stop?.();
  stop = null;
});

describe('deck page', () => {
  it('returns null without data', () => {
    const env = makeEnv('<p>nothing</p>');
    expect(bootDeck(env, mode)).toBeNull();
  });

  it('shows slide one, builds steps with keys and updates counter and progress', () => {
    const env = makeEnv(deckMarkup());
    const deck = bootDeck(env, mode)!;
    stop = deck.destroy;
    expect(active()).toBe('One');
    expect(document.querySelector('.pnx-counter')?.textContent).toBe('1 / 3');
    key('ArrowRight');
    expect(document.querySelectorAll('.pnx-slide.is-active .is-built')).toHaveLength(1);
    key('PageDown');
    key('ArrowRight');
    expect(active()).toBe('Two');
    expect(document.querySelector('.pnx-counter')?.textContent).toBe('2 / 3');
    expect(document.location.hash).toBe('#s1');
    expect(document.location.search).toBe('?step=2');
    key('ArrowLeft');
    expect(active()).toBe('One');
    expect(document.querySelectorAll('.pnx-slide.is-active .is-built')).toHaveLength(2);
  });

  it('opens a deep link and remembers the last slide', () => {
    let env = makeEnv(deckMarkup(), { hash: '#3' });
    stop = bootDeck(env, mode)!.destroy;
    expect(active()).toBe('Three');
    expect(env.storage.map.get('pnyx:testdeck:last')).toBe('2');
    stop();
    FakeChannel.hubs.clear();
    env = makeEnv(deckMarkup());
    env.storage.setItem('pnyx:testdeck:last', '1');
    stop = bootDeck(env, mode)!.destroy;
    expect(active()).toBe('Two');
    // The toast waits to see whether a speaker page answers, and offers the way back to the start.
    expect(document.querySelector('.pnx-toast')).toBeNull();
    env.clock.advance(500);
    expect(document.querySelector('.pnx-toast')?.textContent).toContain('slide 2');
    document.querySelector<HTMLButtonElement>('.pnx-toast-action')!.click();
    expect(active()).toBe('One');
    expect(document.querySelector('.pnx-timers')).toBeNull();
  });

  it('starts at slide 1 when Remember last slide is off', () => {
    const env = makeEnv(deckMarkup());
    env.storage.setItem('pnyx:testdeck:last', '1');
    env.storage.setItem('pnyx:remember-slide', 'off');
    stop = bootDeck(env, mode)!.destroy;
    expect(active()).toBe('One');
    env.clock.advance(500);
    expect(document.querySelector('.pnx-toast')).toBeNull();
  });

  it('toggles blackout with B and returns with a navigation key', () => {
    stop = bootDeck(makeEnv(deckMarkup()), mode)!.destroy;
    key('b');
    expect(document.querySelector<HTMLElement>('.pnx-screen')?.hidden).toBe(false);
    expect(document.querySelector('.pnx-screen')?.getAttribute('data-mode')).toBe('black');
    key('ArrowRight');
    expect(document.querySelector<HTMLElement>('.pnx-screen')?.hidden).toBe(true);
    expect(active()).toBe('One');
    key('w');
    expect(document.querySelector('.pnx-screen')?.getAttribute('data-mode')).toBe('white');
    key('Escape');
    expect(document.querySelector<HTMLElement>('.pnx-screen')?.hidden).toBe(true);
  });

  it('opens help and the overview and picks a slide with the keyboard', () => {
    stop = bootDeck(makeEnv(deckMarkup()), mode)!.destroy;
    key('?');
    expect(document.querySelector<HTMLElement>('.pnx-help')?.hidden).toBe(false);
    key('Escape');
    expect(document.querySelector<HTMLElement>('.pnx-help')?.hidden).toBe(true);
    key('g');
    expect(document.querySelector<HTMLElement>('.pnx-overview')?.hidden).toBe(false);
    expect(document.querySelectorAll('.pnx-thumb')).toHaveLength(3);
    key('ArrowRight');
    key('ArrowRight');
    key('Enter');
    expect(document.querySelector<HTMLElement>('.pnx-overview')?.hidden).toBe(true);
    expect(active()).toBe('Three');
  });

  it('tells the user when the speaker window is blocked', () => {
    const env = makeEnv(deckMarkup());
    (env.win as { open: unknown }).open = () => null;
    stop = bootDeck(env, mode)!.destroy;
    key('s');
    expect(document.querySelector('.pnx-toast')?.textContent).toContain('notes.html');
  });

  it('opens the speaker window on a gesture', () => {
    const env = makeEnv(deckMarkup());
    const calls: string[] = [];
    (env.win as { open: unknown }).open = (url: string) => (
      calls.push(url),
      { focus: () => undefined }
    );
    stop = bootDeck(env, mode)!.destroy;
    key('s');
    expect(calls[0]).toMatch(/notes\.html#1$/);
  });

  it('hides the cursor after two seconds and, with "after 3 s", the controls after three', () => {
    const env = makeEnv(deckMarkup());
    env.storage.setItem('pnyx:chrome-hide', '3');
    stop = bootDeck(env, mode)!.destroy;
    key('ArrowRight');
    env.clock.advance(2100);
    expect(document.documentElement.classList.contains('pnx-idle-cursor')).toBe(true);
    expect(document.documentElement.classList.contains('pnx-idle')).toBe(false);
    env.clock.advance(1000);
    expect(document.documentElement.classList.contains('pnx-idle')).toBe(true);
    key('ArrowRight');
    expect(document.documentElement.classList.contains('pnx-idle-cursor')).toBe(false);
  });

  it('keeps the controls in the corner by default and reveals them on a visit, a tap or Tab', () => {
    const env = makeEnv(deckMarkup());
    stop = bootDeck(env, mode)!.destroy;
    const html = document.documentElement;
    const move = (x: number, y: number, type = 'mouse'): void => {
      const e = new Event('pointermove') as Event & Record<string, unknown>;
      Object.assign(e, { clientX: x, clientY: y, pointerType: type });
      window.dispatchEvent(e);
    };
    const { innerWidth: w, innerHeight: h } = window;
    expect(html.getAttribute('data-pnx-controls')).toBe('corner');
    expect(html.getAttribute('data-pnx-reveal')).toBeNull();
    move(w / 2, h / 2);
    expect(html.getAttribute('data-pnx-reveal')).toBeNull();
    // The pnyx mark sits bottom right by default, so the controls and their zone are bottom left.
    html.setAttribute('data-pnx-mark', 'bottom-right');
    move(5, h - 5);
    expect(html.getAttribute('data-pnx-reveal')).toBe('handle');
    document.querySelector('.pnx-handle')!.dispatchEvent(new Event('pointerenter'));
    expect(html.getAttribute('data-pnx-reveal')).toBe('open');
    document.querySelector('.pnx-controls')!.dispatchEvent(new Event('pointerleave'));
    env.clock.advance(2500);
    expect(html.getAttribute('data-pnx-reveal')).toBe('hidden');
  });

  it('opens the overview from ?mode=overview and a slide id', () => {
    const env = makeEnv(deckMarkup(), { hash: '#s2' });
    window.history.replaceState(null, '', '/?mode=overview#s2');
    stop = bootDeck(env, mode)!.destroy;
    expect(active()).toBe('Three');
    expect(document.querySelector<HTMLElement>('.pnx-overview')?.hidden).toBe(false);
    window.history.replaceState(null, '', '/');
  });

  it('shows every slide in print mode and has no chrome', () => {
    const env = makeEnv(deckMarkup());
    const deck = bootDeck(env, { print: true, isStatic: false, reduced: false })!;
    stop = deck.destroy;
    expect(document.querySelectorAll('.pnx-slide.is-active')).toHaveLength(3);
    expect(document.querySelector('.pnx-chrome')).toBeNull();
    expect(document.documentElement.classList.contains('pnx-print')).toBe(true);
  });

  it('fires slide activation hooks and survives a throwing hook', () => {
    const deck = bootDeck(makeEnv(deckMarkup()), mode)!;
    stop = deck.destroy;
    const seen: string[] = [];
    deck.onSlideActivate(() => {
      throw new Error('boom');
    });
    deck.onSlideActivate((i) => seen.push(`${i.id}:${i.step}`));
    key('ArrowRight');
    key('ArrowRight');
    key('ArrowRight');
    expect(seen).toEqual(['s0:1', 's0:2', 's1:0']);
  });

  it('runs entry animations only when motion is allowed', () => {
    const env = makeEnv(deckMarkup());
    stop = bootDeck(env, { print: false, isStatic: false, reduced: false })!.destroy;
    key('ArrowRight');
    key('ArrowRight');
    expect(document.querySelectorAll('[data-anim-run]').length).toBeGreaterThan(0);
  });
});

describe('notes page', () => {
  it('returns null without data', () => {
    expect(bootNotes(makeEnv('<p>x</p>'))).toBeNull();
  });

  it('renders notes safely, previews, dots and follows a deck over the channel', () => {
    const channel = new FakeChannel('pnyx:testdeck');
    const env = makeEnv(notesMarkup());
    stop = bootNotes(env)!;
    expect(document.querySelector('.pnx-notes-body em')?.textContent).toBe('One');
    expect(document.querySelector('.pnx-notes-body img')).toBeNull();
    document.querySelector<HTMLElement>('.pnx-tab[data-tab="slides"]')!.click();
    expect(document.querySelectorAll('.pnx-pane-slides .pnx-thumb')).toHaveLength(3);
    expect(
      document.querySelector('.pnx-pane-slides .pnx-thumb.is-current .pnx-thumb-cap')?.textContent,
    ).toBe('1One');
    expect(document.querySelector('.pnx-preview-next .pnx-slide h2')?.textContent).toBe('Two');
    document.querySelectorAll<HTMLButtonElement>('.pnx-pane-slides .pnx-thumb')[2]!.click();
    expect(document.querySelector('.pnx-notes-body em')?.textContent).toBe('Three');
    expect(document.querySelector('.pnx-preview-next .pnx-slide')).toBeNull();
    expect(document.querySelector('.pnx-status')?.getAttribute('data-status')).toBe('waiting');
    channel.close();
  });

  it('switches tools with keys, undoes and clears with feedback', () => {
    stop = bootNotes(makeEnv(notesMarkup()))!;
    key('d');
    expect(document.querySelector('.pnx-preview-current')?.getAttribute('data-tool')).toBe('pen');
    expect(document.querySelector('.pnx-toast')?.textContent).toContain('Pen');
    key('d');
    expect(document.querySelector('.pnx-preview-current')?.getAttribute('data-tool')).toBe(
      'pointer',
    );
    key('z');
    expect(document.querySelector('.pnx-toast')?.textContent).toBe('Nothing to undo');
    key('c');
    expect(document.querySelector('.pnx-toast-action')).not.toBeNull();
  });

  it('pauses the timer and persists the font size', () => {
    const env = makeEnv(notesMarkup());
    stop = bootNotes(env)!;
    expect(document.querySelector('.pnx-timers')?.classList.contains('is-ready')).toBe(true);
    expect(document.querySelector('.pnx-total')?.textContent).toBe('Ready');
    key('t');
    expect(document.querySelector('.pnx-timers')?.classList.contains('is-ready')).toBe(false);
    env.clock.advance(1000);
    key('t');
    expect(document.querySelector('.pnx-timers')?.classList.contains('is-paused')).toBe(true);
    key('+');
    expect(env.storage.map.get('pnyx:font')).toBe('1.6');
    expect(document.querySelector('.pnx-chip')?.getAttribute('data-pace')).toBe('ontrack');
  });
});
