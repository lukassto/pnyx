// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { bootDeck } from '../../src/deck/main';
import { DEFAULTS } from '../../src/config/defaults';
import { DEFAULT_LOOK } from '../../src/logic/look';
import { createSession } from '../../src/logic/session';
import { createDrawOps } from '../../src/logic/session-draw';
import { selectTransports } from '../../src/logic/transport';
import { bootNotes } from '../../src/notes/main';
import { FakeChannel } from '../helpers/fakes';
import { deckMarkup, fixRect, key, makeEnv, notesMarkup, ptr } from '../helpers/page';

// The type parameter only picks the element type the test expects.
// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters
const $ = <T extends Element = HTMLElement>(sel: string): T => document.querySelector<T>(sel)!;
const FADE_MS = 2000;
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

const peerOf = (env: Env) =>
  createSession({
    deckId: 'testdeck',
    id: 'peer',
    draw: createDrawOps,
    limits: { total: 3, steps: [2, 2, 2] },
    clock: env.clock,
    transports: selectTransports({ channel: (n) => new FakeChannel(n) }, 'testdeck'),
  });

function speaker() {
  const env = makeEnv(notesMarkup());
  stop = bootNotes(env)!;
  fixRect($('.pnx-preview-current .pnx-stage'), { left: 0, top: 0, width: 1000, height: 562 });
  const seen: { on: boolean; x: number; y: number }[] = [];
  peerOf(env).on((e) => e.t === 'cur' && seen.push({ on: e.on, x: e.x, y: e.y }));
  return { env, seen, vp: $('.pnx-preview-current .pnx-viewport') };
}

describe('the pointer tool on the speaker page', () => {
  it('is the tool when the page opens and mirrors the mouse position, throttled', () => {
    const { env, seen, vp } = speaker();
    expect($('.pnx-tool[data-tool="pointer"]').classList.contains('is-on')).toBe(true);
    expect($('.pnx-preview-current').getAttribute('data-tool')).toBe('pointer');
    ptr(vp, 'pointermove', 500, 281);
    ptr(vp, 'pointermove', 600, 281);
    expect(seen).toEqual([{ on: true, x: 0.5, y: 0.5 }]);
    env.clock.advance(DEFAULTS.arrow.throttleMs);
    ptr(vp, 'pointermove', 600, 281);
    expect(seen).toHaveLength(2);
    expect(seen[1]?.x).toBeCloseTo(0.6);
  });
  it('tells the deck to hide the arrow when the mouse leaves', () => {
    const { seen, vp } = speaker();
    ptr(vp, 'pointermove', 500, 281);
    ptr(vp, 'pointerleave', 0, 0);
    expect(seen.at(-1)?.on).toBe(false);
  });
  it('toggles with P, sends nothing while off and hides the arrow at once', () => {
    const { env, seen, vp } = speaker();
    ptr(vp, 'pointermove', 500, 281);
    key('p');
    expect($('.pnx-tool[data-tool="pointer"]').classList.contains('is-on')).toBe(false);
    expect(seen.at(-1)?.on).toBe(false);
    const n = seen.length;
    env.clock.advance(100);
    ptr(vp, 'pointermove', 520, 281);
    expect(seen).toHaveLength(n);
    key('p');
    expect($('.pnx-tool[data-tool="pointer"]').classList.contains('is-on')).toBe(true);
  });
  it('falls back to the pointer when another tool is left with its key or Escape', () => {
    speaker();
    key('d');
    expect($('.pnx-preview-current').getAttribute('data-tool')).toBe('pen');
    key('d');
    expect($('.pnx-preview-current').getAttribute('data-tool')).toBe('pointer');
    key('m');
    key('Escape');
    expect($('.pnx-preview-current').getAttribute('data-tool')).toBe('pointer');
  });
  it('sends nothing when the pointer is private, and hides the arrow in marks mode', () => {
    const { env, seen, vp } = speaker();
    env.storage.setItem('pnyx:testdeck:mirror-pointer', 'off');
    ptr(vp, 'pointermove', 500, 281);
    expect(seen).toHaveLength(0);
    env.storage.setItem('pnyx:testdeck:mirror-pointer', 'on');
    ptr(vp, 'pointermove', 500, 281);
    expect(seen).toHaveLength(1);
    key('m');
    expect(seen.at(-1)?.on).toBe(false);
  });
  it('offers the pointer settings: show on the deck and three sizes', () => {
    speaker();
    $('[aria-label="Settings"]').click();
    const text = $('.pnx-settings').textContent;
    expect(text).toContain('Show pointer on the deck');
    for (const size of ['Small', 'Medium', 'Large']) expect(text).toContain(size);
  });
});

describe('the mirrored arrow on the deck', () => {
  function deck() {
    const env = makeEnv(deckMarkup());
    const frames: (() => void)[] = [];
    (window as unknown as { requestAnimationFrame: unknown }).requestAnimationFrame = (
      fn: () => void,
    ) => frames.push(fn);
    stop = bootDeck(env, { print: false, isStatic: true, reduced: false })!.destroy;
    return { env, peer: peerOf(env), frames, el: () => $('.pnx-stage .pnx-cur') };
  }
  it('appears where the speaker points, inside the overlay of the stage', () => {
    const { peer, el } = deck();
    expect(el().classList.contains('is-on')).toBe(false);
    peer.cursor(true, 0.25, 0.5, 0);
    expect(el().classList.contains('is-on')).toBe(true);
    expect(document.documentElement.getAttribute('data-pointersize')).toBe('large');
    expect(el().parentElement?.classList.contains('pnx-overlay')).toBe(true);
  });
  it('eases between samples with animation frames', () => {
    const { env, peer, frames, el } = deck();
    peer.cursor(true, 0, 0, 0);
    frames.shift()?.();
    peer.cursor(true, 1, 1, 0);
    env.clock.advance(16);
    frames.shift()?.();
    const x = Number(/translate\(([\d.]+)px/.exec(el().style.transform)?.[1]);
    expect(x).toBeGreaterThan(0);
    expect(x).toBeLessThan(1920);
  });
  it('fades after two seconds of rest, and hides on leave', () => {
    const { env, peer, el } = deck();
    peer.cursor(true, 0.5, 0.5, 0);
    env.clock.advance(FADE_MS - 1);
    expect(el().classList.contains('is-on')).toBe(true);
    peer.cursor(true, 0.6, 0.5, 0);
    env.clock.advance(FADE_MS - 1);
    expect(el().classList.contains('is-on')).toBe(true);
    env.clock.advance(1);
    expect(el().classList.contains('is-on')).toBe(false);
    peer.cursor(true, 0.5, 0.5, 0);
    peer.cursor(false, 0, 0, 0);
    expect(el().classList.contains('is-on')).toBe(false);
  });
  it('ignores another slide and follows the settings', () => {
    const { env, peer, el } = deck();
    peer.cursor(true, 0.5, 0.5, 2);
    expect(el().classList.contains('is-on')).toBe(false);
    env.storage.setItem('pnyx:testdeck:mirror-pointer', 'off');
    peer.cursor(true, 0.5, 0.5, 0);
    expect(el().classList.contains('is-on')).toBe(false);
    env.storage.setItem('pnyx:testdeck:mirror-pointer', 'on');
    env.storage.setItem('pnyx:pointer-size', 'large');
    window.dispatchEvent(new StorageEvent('storage', { key: 'pnyx:pointer-size' }));
    expect(document.documentElement.getAttribute('data-pointersize')).toBe('large');
  });
});

describe('marks in progress, mirrored live', () => {
  interface Draft {
    on: boolean;
    kind: string;
    a: readonly number[];
    b: readonly number[];
  }
  function drawing() {
    const { env, vp } = speaker();
    const seen: Draft[] = [];
    peerOf(env).on((e) => e.t === 'draft' && seen.push(e));
    key('m');
    return { env, vp, seen };
  }
  it('sends the pin at pointer-down and the growing box while dragging, then clears it', () => {
    const { env, vp, seen } = drawing();
    ptr(vp, 'pointerdown', 200, 100);
    expect(seen.at(-1)).toMatchObject({ on: true, kind: 'pin', a: [0.2, expect.any(Number)] });
    env.clock.advance(DEFAULTS.pointerThrottleMs);
    ptr(vp, 'pointermove', 600, 400);
    expect(seen.at(-1)).toMatchObject({ on: true, kind: 'box' });
    expect(seen.at(-1)?.b[0]).toBeCloseTo(0.6);
    ptr(vp, 'pointerup', 600, 400);
    expect(seen.at(-1)?.on).toBe(false);
  });
  it('throttles the samples', () => {
    const { vp, seen } = drawing();
    ptr(vp, 'pointerdown', 200, 100);
    ptr(vp, 'pointermove', 300, 200);
    ptr(vp, 'pointermove', 400, 300);
    expect(seen).toHaveLength(1);
  });
  it('discards the draft on Escape, and a later release adds no mark', () => {
    const { vp, seen } = drawing();
    ptr(vp, 'pointerdown', 200, 100);
    key('Escape');
    expect(seen.at(-1)?.on).toBe(false);
    ptr(vp, 'pointerup', 600, 400);
    expect(document.querySelectorAll('.pnx-preview-current .pnx-mark')).toHaveLength(0);
  });
  it('sends nothing while drawing when the live setting or the marks setting is off', () => {
    for (const key_ of ['mirror-live', 'mirror-marks']) {
      FakeChannel.hubs.clear();
      stop?.();
      const { env, vp, seen } = drawing();
      env.storage.setItem(`pnyx:testdeck:${key_}`, 'off');
      ptr(vp, 'pointerdown', 200, 100);
      ptr(vp, 'pointerup', 600, 400);
      expect(seen.filter((d) => d.on)).toHaveLength(0);
    }
  });
  it('shows the growing box and the pin on the deck, hides them on discard and follows the settings', () => {
    const env = makeEnv(deckMarkup());
    stop = bootDeck(env, { print: false, isStatic: true, reduced: false })!.destroy;
    const peer = peerOf(env);
    const box = () => $('.pnx-stage > .pnx-overlay .pnx-region');
    const pin = () => $('.pnx-stage > .pnx-overlay .pnx-ghost');
    peer.draft(true, 'pin', 0, [0.2, 0.3], [0.2, 0.3]);
    expect(pin().hidden).toBe(false);
    peer.draft(true, 'box', 0, [0.6, 0.5], [0.2, 0.3]);
    expect(pin().hidden).toBe(true);
    expect(box().hidden).toBe(false);
    expect(box().style.getPropertyValue('--x')).toBe('20%');
    expect(box().style.getPropertyValue('--w')).toBe('40%');
    peer.draft(false, 'pin', 0, [0, 0], [0, 0]);
    expect(box().hidden).toBe(true);
    env.storage.setItem('pnyx:testdeck:mirror-live', 'off');
    peer.draft(true, 'box', 0, [0.6, 0.5], [0.2, 0.3]);
    expect(box().hidden).toBe(true);
    env.storage.setItem('pnyx:testdeck:mirror-live', 'on');
    env.storage.setItem('pnyx:testdeck:mirror-marks', 'off');
    peer.draft(true, 'box', 0, [0.6, 0.5], [0.2, 0.3]);
    expect(box().hidden).toBe(true);
  });
  it('drops a draft that is never finished', () => {
    const env = makeEnv(deckMarkup());
    stop = bootDeck(env, { print: false, isStatic: true, reduced: false })!.destroy;
    peerOf(env).draft(true, 'box', 0, [0.6, 0.5], [0.2, 0.3]);
    env.clock.advance(DEFAULTS.pointerHideMs);
    expect($('.pnx-stage > .pnx-overlay .pnx-region').hidden).toBe(true);
  });
});

describe('the look travels to the deck', () => {
  it('sends the look when a setting changes and applies a received look on the deck', () => {
    const { env } = speaker();
    const seen: Record<string, string>[] = [];
    peerOf(env).on((e) => e.t === 'look' && seen.push(e.look));
    $('[aria-label="Settings"]').click();
    env.storage.setItem('pnyx:mark-color', 'red');
    window.dispatchEvent(new StorageEvent('storage', { key: 'pnyx:mark-color' }));
    expect(seen.at(-1)?.markColor).toBe('red');
    expect(document.documentElement.getAttribute('data-markcolor')).toBe('red');
    env.clock.advance(DEFAULTS.heartbeatMs);
    expect(seen.length).toBeGreaterThan(1);
  });
  it('colours the deck from the message without any stored setting, typed colours included', () => {
    const env = makeEnv(deckMarkup());
    stop = bootDeck(env, { print: false, isStatic: true, reduced: false })!.destroy;
    const html = document.documentElement;
    const peer = peerOf(env);
    peer.look({ ...DEFAULT_LOOK, markColor: '#2563eb', pointerStyle: 'ring', pointerSize: 'xl' });
    expect(html.getAttribute('data-pointerstyle')).toBe('ring');
    expect(html.getAttribute('data-pointersize')).toBe('xl');
    expect(html.style.getPropertyValue('--pnx-anno')).toBe('#2563eb');
    peer.look(DEFAULT_LOOK);
    expect(html.style.getPropertyValue('--pnx-anno')).toBe('');
  });
});
