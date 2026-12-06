// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { bootDeck } from '../../src/deck/main';
import { FakeChannel } from '../helpers/fakes';
import { deckMarkup, key, makeEnv } from '../helpers/page';

const mode = { print: false, isStatic: true, reduced: false };
const active = (): string => document.querySelector('.pnx-slide.is-active h2')?.textContent ?? '';
const hidden = (sel: string): boolean => document.querySelector<HTMLElement>(sel)!.hidden === true;
const screenMode = (): string | null =>
  document.querySelector('.pnx-screen')?.getAttribute('data-mode') ?? null;
const toast = (): string => document.querySelector('.pnx-toast')?.textContent ?? '';

let stop: (() => void) | null = null;
const boot = () => {
  const env = makeEnv(deckMarkup());
  stop = bootDeck(env, mode)!.destroy;
  return env;
};
beforeEach(() => FakeChannel.hubs.clear());
afterEach(() => {
  stop?.();
  stop = null;
});

describe('typing a slide number', () => {
  it('jumps on Enter and shows the digits in a badge until then', () => {
    boot();
    key('3');
    expect(hidden('.pnx-goto')).toBe(false);
    expect(document.querySelector('.pnx-goto')?.textContent).toContain('3');
    key('Enter');
    expect(active()).toBe('Three');
    expect(hidden('.pnx-goto')).toBe(true);
  });
  it('Backspace drops the last digit before it goes back a slide', () => {
    const env = boot();
    key('PageDown');
    key('PageDown');
    key('PageDown');
    expect(active()).toBe('Two');
    key('1');
    key('Backspace');
    expect(hidden('.pnx-goto')).toBe(true);
    expect(active()).toBe('Two');
    env.clock.advance(1500);
    key('Backspace');
    expect(active()).toBe('One');
  });
  it('Escape forgets the digits and the badge goes away by itself after a pause', () => {
    const env = boot();
    key('2');
    key('Escape');
    expect(hidden('.pnx-goto')).toBe(true);
    key('Enter');
    expect(active()).toBe('One');
    key('2');
    env.clock.advance(5000);
    expect(hidden('.pnx-goto')).toBe(true);
  });
  it('ignores digits and navigation while the overview is open', () => {
    boot();
    key('g');
    key('2');
    expect(hidden('.pnx-goto')).toBe(true);
    key('Home');
    key('PageDown');
    expect(active()).toBe('One');
  });
});

describe('Escape order', () => {
  it('closes help first, then the overview, then the black screen', () => {
    boot();
    key('b');
    key('g');
    key('?');
    expect(hidden('.pnx-help')).toBe(false);
    key('Escape');
    expect(hidden('.pnx-help')).toBe(true);
    expect(hidden('.pnx-overview')).toBe(false);
    key('Escape');
    expect(hidden('.pnx-overview')).toBe(true);
    expect(screenMode()).toBe('black');
    expect(hidden('.pnx-screen')).toBe(false);
    key('Escape');
    expect(hidden('.pnx-screen')).toBe(true);
  });
  it('does nothing visible when nothing is open', () => {
    boot();
    key('Escape');
    expect(active()).toBe('One');
    expect(hidden('.pnx-screen')).toBe(true);
  });
});

describe('black and white screen', () => {
  it('keeps the audience page free of toasts while the screen is blank', () => {
    boot();
    key('b');
    expect(screenMode()).toBe('black');
    expect(toast()).toBe('');
    key('w');
    expect(screenMode()).toBe('white');
    expect(toast()).toBe('');
  });
  it('pressing the same key again brings the slide back', () => {
    boot();
    key('b');
    key('b');
    expect(hidden('.pnx-screen')).toBe(true);
    key('w');
    key('b');
    expect(screenMode()).toBe('black');
  });
  it('swaps B and W with the blank screen setting', () => {
    const env = makeEnv(deckMarkup());
    env.storage.setItem('pnyx:blackout', 'white');
    stop = bootDeck(env, mode)!.destroy;
    key('b');
    expect(screenMode()).toBe('white');
  });
});

describe('view and fullscreen keys', () => {
  it('toggles the overview with G and closes it with G again', () => {
    boot();
    key('g');
    expect(hidden('.pnx-overview')).toBe(false);
    key('g');
    expect(hidden('.pnx-overview')).toBe(true);
  });
  it('tells the viewer when fullscreen is not available', async () => {
    boot();
    key('f');
    await new Promise((r) => setTimeout(r, 0));
    expect(toast()).toContain('Fullscreen is not available');
  });
});
