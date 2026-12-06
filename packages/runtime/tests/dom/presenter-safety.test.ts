// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { bootDeck } from '../../src/deck/main';
import { createSlides } from '../../src/deck/slides';
import { createSession } from '../../src/logic/session';
import { selectTransports } from '../../src/logic/transport';
import { bootNotes } from '../../src/notes/main';
import { uiMessages } from '../../src/messages';
import { FakeChannel } from '../helpers/fakes';
import { deckMarkup, key, makeEnv, notesMarkup } from '../helpers/page';

// The type parameter only picks the element type the test expects.
// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters
const $ = <T extends Element = HTMLElement>(sel: string): T => document.querySelector<T>(sel)!;
const $$ = (sel: string): HTMLElement[] => Array.from(document.querySelectorAll<HTMLElement>(sel));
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

describe('blackout on the speaker page', () => {
  it('shows a chip, pressed toggles and a dimmed preview, and the chip resumes', () => {
    const env = makeEnv(notesMarkup());
    stop = bootNotes(env)!;
    expect($('.pnx-blank-chip').hidden).toBe(true);
    key('b');
    const chip = $('.pnx-blank-chip');
    expect(chip.hidden).toBe(false);
    expect(chip.textContent).toBe(en['bar.blank.black']);
    const [b, w] = $$('.pnx-blank-btn');
    expect(b?.getAttribute('aria-pressed')).toBe('true');
    expect(w?.getAttribute('aria-pressed')).toBe('false');
    expect($('.pnx-preview-current').classList.contains('is-blank')).toBe(true);
    expect($('.pnx-blank-label').textContent).toBe(en['notes.blankLabel.black']);
    w?.click();
    expect($('.pnx-blank-chip').textContent).toBe(en['bar.blank.white']);
    expect(w?.getAttribute('aria-pressed')).toBe('true');
    chip.click();
    expect(chip.hidden).toBe(true);
    expect($('.pnx-preview-current').classList.contains('is-blank')).toBe(false);
    expect($('.pnx-blank-label').hidden).toBe(true);
  });
});

describe('overview and go to slide on the speaker page', () => {
  it('opens with G and O, marks the current slide, moves with arrows, jumps with Enter, closes with Esc', () => {
    stop = bootNotes(makeEnv(notesMarkup()))!;
    key('ArrowRight');
    key('ArrowRight');
    key('ArrowRight');
    expect($('.pnx-overview').hidden).toBe(true);
    key('g');
    expect($('.pnx-overview').hidden).toBe(false);
    const cells = $$('.pnx-overview .pnx-thumb');
    expect(cells).toHaveLength(3);
    expect(cells[1]?.classList.contains('is-current')).toBe(true);
    expect(cells[1]?.querySelector('.pnx-thumb-cap')?.textContent).toBe('2Two');
    key('ArrowLeft');
    key('Enter');
    expect($('.pnx-overview').hidden).toBe(true);
    expect($('.pnx-caption-text').textContent).toContain('Now 1 /');
    key('o');
    expect($('.pnx-overview').hidden).toBe(false);
    key('ArrowRight');
    key('Escape');
    expect($('.pnx-overview').hidden).toBe(true);
    expect($('.pnx-caption-text').textContent).toContain('Now 1 /');
    key('o');
    $$('.pnx-overview .pnx-thumb')[2]?.click();
    expect($('.pnx-caption-text').textContent).toContain('Now 3 /');
  });

  it('types a number, shows a badge, jumps with Enter, cancels with Esc and the timeout', () => {
    const env = makeEnv(notesMarkup());
    stop = bootNotes(env)!;
    key('3');
    expect($('.pnx-goto').hidden).toBe(false);
    expect($('.pnx-goto').textContent).toBe('Go to 3');
    key('Enter');
    expect($('.pnx-goto').hidden).toBe(true);
    expect($('.pnx-caption-text').textContent).toContain('Now 3 /');
    key('1');
    key('Escape');
    expect($('.pnx-goto').hidden).toBe(true);
    key('Enter');
    expect($('.pnx-caption-text').textContent).toContain('Now 3 /');
    key('2');
    env.clock.advance(2100);
    expect($('.pnx-goto').hidden).toBe(true);
    key('ArrowLeft');
    expect($('.pnx-caption-text').textContent).toContain('Now 3 /');
    key('9');
    key('Enter');
    expect($('.pnx-caption-text').textContent).toContain('Now 3 /');
    key('1');
    key('Backspace');
    expect($('.pnx-goto').hidden).toBe(true);
  });

  it('keeps 1 to 4 as pen colours while the pen is in hand', () => {
    stop = bootNotes(makeEnv(notesMarkup()))!;
    key('d');
    key('2');
    expect($('.pnx-goto').hidden).toBe(true);
    expect($$('.pnx-swatches .pnx-swatch')[1]?.classList.contains('is-on')).toBe(true);
  });
});

describe('the timer and pacing on the speaker page', () => {
  it('reads Ready until the first step forward, then runs, and shows the slide against its plan', () => {
    const env = makeEnv(notesMarkup());
    stop = bootNotes(env)!;
    expect($('.pnx-total').textContent).toBe(en['notes.ready']);
    expect($('.pnx-pause').getAttribute('aria-label')).toBe(en['notes.start']);
    env.clock.advance(5000);
    key('ArrowLeft');
    expect($('.pnx-total').textContent).toBe(en['notes.ready']);
    key('ArrowRight');
    env.clock.advance(45_000);
    key('ArrowRight');
    env.clock.advance(1000);
    $('.pnx-timers');
    key('ArrowLeft');
    expect($('.pnx-total').textContent).not.toBe(en['notes.ready']);
    expect($('.pnx-slide-clock').textContent).toMatch(/^slide 00:\d\d \/ plan 01:00$/);
  });

  it('says why in visible text and counts skipped slides without calling them a lead', () => {
    const env = makeEnv(notesMarkup());
    stop = bootNotes(env)!;
    key('ArrowRight');
    env.clock.advance(1000);
    // A jump from slide 1 to slide 3 skips slide 2 and its minute of plan.
    key('3');
    key('Enter');
    expect($('.pnx-chip').hidden).toBe(false);
    // Only the second spent on slide 1 against its minute counts: 59 s ahead, not 119 s.
    expect($('.pnx-chip').textContent).toBe('00:59 ahead, 1 skipped');
    expect($('.pnx-pace-why').textContent).toBe(en['notes.causeAhead']);
    expect($('.pnx-pace-why').hidden).toBe(false);
  });
});

describe('resume', () => {
  it('offers Start from slide 1 on the speaker page when it opens in the middle', () => {
    const env = makeEnv(notesMarkup());
    env.storage.setItem('pnyx:testdeck:last', '2');
    stop = bootNotes(env)!;
    expect($('.pnx-caption-text').textContent).toContain('Now 3 /');
    env.clock.advance(500);
    expect($('.pnx-toast').textContent).toContain('Back at slide 3');
    $('.pnx-toast-action').click();
    expect($('.pnx-caption-text').textContent).toContain('Now 1 /');
    expect($('.pnx-total').textContent).toBe(en['notes.ready']);
  });

  it('starts at slide 1 on a new session when Remember last slide is off', () => {
    const env = makeEnv(notesMarkup());
    env.storage.setItem('pnyx:testdeck:last', '2');
    env.storage.setItem('pnyx:remember-slide', 'off');
    stop = bootNotes(env)!;
    expect($('.pnx-caption-text').textContent).toContain('Now 1 /');
    env.clock.advance(500);
    expect(document.querySelector('.pnx-toast-action')).toBeNull();
  });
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
    expect(document.querySelector('.pnx-toast')).toBeNull();
    key('b');
    const peer = peerOf(env);
    peer.blackout('white');
    key('Escape');
    expect(document.querySelector('.pnx-toast')?.textContent ?? '').not.toContain(
      en['toast.synced'],
    );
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
