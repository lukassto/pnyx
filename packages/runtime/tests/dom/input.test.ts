// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { bindInput } from '../../src/deck/input';
import { bootSpeaker as bootNotes } from '../../src/speaker/boot';
import { createPageOverlay } from '../../src/dom/ink';
import {
  readStore,
  realEnv,
  safeStorage,
  systemClock,
  transportDeps,
  writeStore,
} from '../../src/dom/env';
import { toggleFullscreen } from '../../src/dom/wake';
import { initialState, type SyncState } from '../../src/logic/state';
import { FakeChannel } from '../helpers/fakes';
import { key, makeEnv, notesMarkup } from '../helpers/page';
import type { Win } from '../../src/dom/env';

const ptr = (
  el: Element,
  type: string,
  x: number,
  y: number,
  extra: Record<string, unknown> = {},
): void => {
  const e = new MouseEvent(type, {
    clientX: x,
    clientY: y,
    bubbles: true,
    cancelable: true,
    button: 0,
  });
  Object.assign(e, { pointerId: 1, pointerType: 'touch', ...extra });
  el.dispatchEvent(e);
};

describe('deck input', () => {
  it('handles swipes, edge taps and ignores typing targets', () => {
    const env = makeEnv('<div id="r"></div><input id="i">');
    const steps: string[] = [];
    const root = document.getElementById('r')!;
    const stop = bindInput(env, root, {
      action: (a) => steps.push(a.t),
      raw: () => false,
      step: (d) => steps.push(d),
      activity: () => steps.push('act'),
      touch: () => true,
      accel: () => true,
      click: () => false,
    });
    ptr(root, 'pointerdown', 300, 100);
    ptr(root, 'pointerup', 100, 110);
    ptr(root, 'pointerdown', 100, 100);
    ptr(root, 'pointerup', 300, 100);
    ptr(root, 'pointerdown', 100, 100);
    ptr(root, 'pointerup', 100, 300);
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1000 });
    ptr(root, 'pointerdown', 20, 100);
    ptr(root, 'pointerup', 20, 100);
    ptr(root, 'pointerdown', 980, 100);
    ptr(root, 'pointerup', 980, 100);
    expect(steps.filter((s) => s === 'next' || s === 'prev')).toEqual([
      'next',
      'prev',
      'prev',
      'next',
    ]);
    const before = steps.length;
    const input = document.getElementById('i')!;
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(steps.length).toBe(before);
    key('ArrowRight');
    expect(steps).toContain('nav');
    stop();
  });
});

describe('env helpers', () => {
  it('builds a real env and survives blocked storage', () => {
    const env = realEnv(window);
    expect(env.randomId()).toMatch(/^[0-9a-f]{12}$/);
    const clock = systemClock(window);
    expect(typeof clock.now()).toBe('number');
    const off = clock.every(1000, () => undefined);
    off();
    clock.after(1, () => undefined)();
    const broken = { localStorage: undefined } as unknown as Win;
    Object.defineProperty(broken, 'localStorage', {
      get: () => {
        throw new Error('denied');
      },
    });
    expect(safeStorage(broken)).toBeNull();
    const bad = {
      ...env,
      storage: {
        getItem: () => {
          throw new Error('x');
        },
        setItem: () => {
          throw new Error('x');
        },
      },
    };
    expect(readStore(bad, 'k')).toBeNull();
    expect(() => writeStore(bad, 'k', 'v')).not.toThrow();
    const deps = transportDeps(makeEnv(''));
    expect(deps.channel).toBeTypeOf('function');
    let got = '';
    const off2 = deps.onStorage?.((k) => (got = k ?? ''));
    window.dispatchEvent(Object.assign(new Event('storage'), { key: 'abc', newValue: 'v' }));
    off2?.();
    expect(got).toBe('abc');
  });
  it('reports fullscreen failure', async () => {
    const env = makeEnv('');
    Object.defineProperty(document.documentElement, 'requestFullscreen', {
      configurable: true,
      value: () => Promise.reject(new Error('no')),
    });
    expect(await toggleFullscreen(env)).toBe(false);
    Object.defineProperty(document.documentElement, 'requestFullscreen', {
      configurable: true,
      value: () => Promise.resolve(),
    });
    expect(await toggleFullscreen(env)).toBe(true);
  });
});

describe('overlay', () => {
  it('draws strokes and marks and fades the laser', () => {
    const env = makeEnv('');
    const o = createPageOverlay(env, { w: 1920, h: 1080 });
    document.body.append(o.el);
    const state: SyncState = {
      ...initialState(0),
      strokes: { a: { id: 'a', slide: 0, tool: 'highlighter', color: 1, pts: [0, 0, 1, 1], l: 1 } },
      marks: {
        p: {
          id: 'p',
          slide: 0,
          kind: 'pin',
          x: 0.5,
          y: 0.5,
          x2: 0.5,
          y2: 0.5,
          n: 1,
          text: '',
          done: false,
          ref: '',
          l: 2,
        },
        b: {
          id: 'b',
          slide: 0,
          kind: 'box',
          x: 0.1,
          y: 0.1,
          x2: 0.3,
          y2: 0.4,
          n: 2,
          text: '',
          done: false,
          ref: '',
          l: 3,
        },
      },
    };
    o.render(state, 0);
    expect(o.el.querySelectorAll('.pnx-hl')).toHaveLength(1);
    expect(o.el.querySelectorAll('.pnx-mark')).toHaveLength(2);
    o.live('pen', 0, [0, 0, 0.5, 0.5]);
    expect(o.el.querySelectorAll('path')).toHaveLength(2);
    o.live('pen', 0, []);
    o.laser(true, 0.5, 0.5);
    expect(o.el.querySelector('.pnx-laser')?.classList.contains('is-on')).toBe(true);
    env.clock.advance(5000);
    expect(o.el.querySelector('.pnx-laser')?.classList.contains('is-on')).toBe(false);
  });
});

describe('drawing on the notes page', () => {
  let stop: (() => void) | null = null;
  afterEach(() => stop?.());
  it('draws, marks, erases and points through pointer events', () => {
    FakeChannel.hubs.clear();
    const env = makeEnv(notesMarkup());
    stop = bootNotes(env)!;
    const vp = document.querySelector<HTMLElement>('.pnx-preview-current .pnx-viewport')!;
    const stage = document.querySelector<HTMLElement>('.pnx-preview-current .pnx-stage')!;
    stage.getBoundingClientRect = () => ({
      left: 0,
      top: 0,
      width: 1000,
      height: 562,
      right: 1000,
      bottom: 562,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    const strokes = (): number =>
      document.querySelectorAll('.pnx-preview-current .pnx-stroke').length;
    key('d');
    ptr(vp, 'pointerdown', 100, 100, { pointerType: 'mouse' });
    ptr(vp, 'pointermove', 300, 200, { pointerType: 'mouse' });
    ptr(vp, 'pointermove', 500, 120, { pointerType: 'mouse' });
    env.clock.advance(100);
    ptr(vp, 'pointermove', 600, 120, { pointerType: 'mouse' });
    ptr(vp, 'pointerup', 700, 100, { pointerType: 'mouse' });
    expect(strokes()).toBe(1);
    key('d');
    key('m');
    ptr(vp, 'pointerdown', 200, 200);
    ptr(vp, 'pointerup', 200, 200);
    ptr(vp, 'pointerdown', 200, 300);
    ptr(vp, 'pointerup', 600, 400);
    expect(document.querySelectorAll('.pnx-preview-current .pnx-mark')).toHaveLength(2);
    key('m');
    key('e');
    ptr(vp, 'pointerdown', 100, 100);
    ptr(vp, 'pointermove', 300, 112);
    ptr(vp, 'pointerup', 300, 112);
    expect(strokes()).toBe(0);
    key('l');
    ptr(vp, 'pointermove', 400, 300);
    ptr(vp, 'pointerleave', 400, 300);
    key('Escape');
    key('3');
    key('Escape');
  });
});

describe('click to advance', () => {
  const setup = (on: boolean) => {
    const env = makeEnv(
      '<div id="r"><p id="text">x</p><button id="b">b</button><div id="code" data-prevent-swipe>c</div></div>',
    );
    const steps: string[] = [];
    const root = document.getElementById('r')!;
    const stop = bindInput(env, root, {
      action: (a) => steps.push(a.t),
      raw: () => false,
      step: (d) => steps.push(d),
      activity: () => undefined,
      touch: () => true,
      accel: () => true,
      click: () => on,
    });
    return { steps, stop, el: document.getElementById('text')!, root };
  };
  const mouse = { pointerType: 'mouse' };
  it('goes forward on the right two thirds and back on the left third, for a mouse only', () => {
    const { steps, stop, el } = setup(true);
    Object.defineProperty(window, 'innerWidth', { value: 900, configurable: true });
    for (const x of [500, 899, 300]) {
      ptr(el, 'pointerdown', x, 100, mouse);
      ptr(el, 'pointerup', x, 100, mouse);
    }
    ptr(el, 'pointerdown', 100, 100, mouse);
    ptr(el, 'pointerup', 100, 100, mouse);
    expect(steps).toEqual(['next', 'next', 'next', 'prev']);
    stop();
  });
  it('does nothing when off, on controls and opted-out areas, after a drag, or with a modifier', () => {
    const off = setup(false);
    ptr(off.el, 'pointerdown', 700, 100, mouse);
    ptr(off.el, 'pointerup', 700, 100, mouse);
    expect(off.steps).toEqual([]);
    off.stop();
    const on = setup(true);
    for (const id of ['b', 'code']) {
      const el = document.getElementById(id)!;
      ptr(el, 'pointerdown', 700, 100, mouse);
      ptr(el, 'pointerup', 700, 100, mouse);
    }
    ptr(on.el, 'pointerdown', 700, 100, mouse);
    ptr(on.el, 'pointerup', 705, 130, mouse);
    ptr(on.el, 'pointerdown', 700, 100, mouse);
    ptr(on.el, 'pointerup', 700, 100, { ...mouse, shiftKey: true });
    expect(on.steps).toEqual([]);
    on.stop();
  });
});

describe('deck input details', () => {
  it('ignores swipes inside data-prevent-swipe and throttles held keys', () => {
    const env = makeEnv('<div id="r"><div id="code" data-prevent-swipe>x</div></div>');
    const steps: string[] = [];
    const root = document.getElementById('r')!;
    const code = document.getElementById('code')!;
    const stop = bindInput(env, root, {
      action: (a) => steps.push(a.t),
      raw: () => false,
      step: (d) => steps.push(d),
      activity: () => undefined,
      touch: () => true,
      accel: () => true,
      click: () => false,
    });
    ptr(code, 'pointerdown', 300, 100);
    ptr(code, 'pointerup', 100, 100);
    expect(steps).toEqual([]);
    key('ArrowRight');
    key('ArrowRight', { repeat: true });
    env.clock.advance(1100);
    key('ArrowRight', { repeat: true });
    expect(steps).toEqual(['nav', 'nav']);
    key('b', { repeat: true });
    expect(steps).toHaveLength(2);
    stop();
  });
});
