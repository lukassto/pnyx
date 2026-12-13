// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { bootDeck } from '../../src/deck/main';
import { createSlides } from '../../src/deck/slides';
import { createSession } from '../../src/logic/session';
import { selectTransports } from '../../src/logic/transport';

import { uiMessages } from '../../src/messages';
import { FakeChannel } from '../helpers/fakes';
import { deckMarkup, key, makeEnv } from '../helpers/page';

// The type parameter only picks the element type the test expects.
// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters
const $ = <T extends Element = HTMLElement>(sel: string): T => document.querySelector<T>(sel)!;
const en = uiMessages('en');
const mode = { print: false, isStatic: false, reduced: false };
let stop: (() => void) | null = null;
const url = (u: string): void => window.history.replaceState(null, '', u);
type Env = ReturnType<typeof makeEnv>;

beforeEach(() => {
  FakeChannel.hubs.clear();
  url('/notes.html');
});
afterEach(() => {
  stop?.();
  stop = null;
  url('/');
});

const peerOf = (env: Env, id = 'peer') =>
  createSession({
    deckId: 'testdeck',
    id,
    limits: { total: 3, steps: [2, 2, 2] },
    clock: env.clock,
    transports: selectTransports({ channel: (n) => new FakeChannel(n) }, 'testdeck'),
  });

describe('the audience deck stays clean', () => {
  const deck = () => {
    const env = makeEnv(deckMarkup());
    stop = bootDeck(env, mode)!.destroy;
    return env;
  };
  it('shows no toast while a speaker page is connected, and removes the one it had', () => {
    const env = deck();
    (window as unknown as { open: () => null }).open = () => null;
    key('s');
    expect($('.pnx-toast').textContent).toContain('notes.html');
    const peer = peerOf(env);
    expect(document.querySelector('.pnx-toast')).toBeNull();
    key('s');
    expect(document.querySelector('.pnx-toast')).toBeNull();
    peer.close();
  });
  it('shows no toast over a blank screen and none for the notes page connecting', () => {
    const env = deck();
    key('b');
    expect(document.querySelector('.pnx-ui-toast:last-child > span')).toBeNull();
    key('b');
    const peer = peerOf(env);
    peer.blackout('white');
    key('Escape');
    expect(
      document.querySelector('.pnx-ui-toast:last-child > span')?.textContent ?? '',
    ).not.toContain(en['toast.synced']);
    peer.close();
  });
  it('keeps minimal feedback on a standalone deck', () => {
    deck();
    key('b');
    expect(document.querySelector('.pnx-toast')).toBeNull();
    key('b');
    expect(document.querySelector('.pnx-toast')).toBeNull();
    (window as unknown as { open: () => null }).open = () => null;
    key('s');
    expect(document.querySelector('.pnx-toast')?.textContent).toContain('notes.html');
  });
  it('types a number with a subtle badge and jumps with Enter', () => {
    deck();
    key('3');
    expect($('.pnx-goto').textContent).toBe('Go to 3');
    key('Enter');
    expect($('.pnx-goto').hidden).toBe(true);
    expect($('.pnx-slide.is-active h2').textContent).toBe('Three');
    key('Enter');
    expect($('.pnx-slide.is-active h2').textContent).toBe('Three');
  });
  it('goes by click when Click to advance is on', () => {
    const env = makeEnv(deckMarkup());
    env.storage.setItem('pnyx:click-advance', 'deck');
    stop = bootDeck(env, mode)!.destroy;
    const vp = $('.pnx-viewport');
    Object.defineProperty(window, 'innerWidth', { value: 900, configurable: true });
    const click = (x: number): void => {
      for (const type of ['pointerdown', 'pointerup']) {
        const e = new MouseEvent(type, { clientX: x, clientY: 50, bubbles: true, button: 0 });
        Object.assign(e, { pointerId: 1, pointerType: 'mouse' });
        vp.dispatchEvent(e);
      }
    };
    click(700);
    click(700);
    click(700);
    click(700);
    expect($('.pnx-slide.is-active h2').textContent).toBe('Two');
    click(100);
    click(100);
    expect($('.pnx-slide.is-active h2').textContent).toBe('One');
  });
});

describe('view transitions on rapid keys', () => {
  it('attaches catch handlers to every promise of a transition', () => {
    const rejects: Promise<unknown>[] = [];
    const doc = document as unknown as { startViewTransition?: unknown };
    const seen: string[] = [];
    doc.startViewTransition = (cb: () => void) => {
      cb();
      const make = (name: string): Promise<unknown> => {
        const p = Promise.reject(new Error(`skipped ${name}`));
        const c = p.catch.bind(p);
        p.catch = ((fn: never) => (seen.push(name), c(fn))) as typeof p.catch;
        rejects.push(p);
        return p;
      };
      return { ready: make('ready'), finished: make('finished'), updateCallbackDone: make('done') };
    };
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
    const env = makeEnv(deckMarkup());
    const stage = $('.pnx-stage');
    const data = JSON.parse($('#pnx-data').textContent) as never;
    const slides = createSlides(env, stage, data, mode, 'fade');
    slides.show(0, 0);
    slides.show(1, 0);
    expect(seen.sort()).toEqual(['done', 'finished', 'ready']);
    delete doc.startViewTransition;
  });
});
