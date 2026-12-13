// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createSession } from '../../src/logic/session';
import { visibleMarks } from '../../src/logic/state';
import { selectTransports } from '../../src/logic/transport';
import { bootSpeaker as bootNotes } from '../../src/speaker/boot';
import { uiMessages } from '../../src/messages';
import { FakeChannel } from '../helpers/fakes';
import { fixRect, key, makeEnv, notesMarkup, ptr } from '../helpers/page';

// The type parameter only picks the element type the test expects.
// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters
const $ = <T extends Element = HTMLElement>(sel: string): T => document.querySelector<T>(sel)!;
const $$ = (sel: string): HTMLElement[] => Array.from(document.querySelectorAll<HTMLElement>(sel));
const en = uiMessages('en');
let stop: (() => void) | null = null;
const url = (u: string): void => window.history.replaceState(null, '', u);

beforeEach(() => {
  FakeChannel.hubs.clear();
  url('/notes.html');
});
afterEach(() => {
  stop?.();
  stop = null;
  url('/');
});

function boot() {
  const env = makeEnv(notesMarkup());
  stop = bootNotes(env)!;
  fixRect($('.pnx-preview-current .pnx-stage'), { left: 0, top: 0, width: 1000, height: 562 });
  return env;
}
const drop = (x: number, y: number): void => {
  const vp = $('.pnx-preview-current .pnx-viewport');
  ptr(vp, 'pointermove', x, y);
  ptr(vp, 'pointerdown', x, y);
  ptr(vp, 'pointerup', x, y);
};
const pins = (): HTMLElement[] => $$('.pnx-preview-current .pnx-mark-pin:not(.pnx-ghost)');
const addThree = (): void => {
  key('m');
  drop(100, 100);
  drop(300, 200);
  drop(500, 300);
  key('Escape');
};
const pressOn = (el: Element): void => ptr(el, 'pointerdown', 0, 0);
const rowButton = (label: string): HTMLElement =>
  $$('.pnx-mtools button').find((b) => b.textContent === label)!;

describe('removing a mark', () => {
  it('gives every mark a round x that removes it, with undo to the same number', () => {
    boot();
    addThree();
    const x = $$('.pnx-preview-current .pnx-mark-x');
    expect(x).toHaveLength(3);
    expect(x[1]?.getAttribute('aria-label')).toBe('Delete mark 2');
    x[1]?.click();
    expect(pins().map((p) => p.textContent)).toEqual(['1', '3']);
    expect($('.pnx-ui-toast:last-child > span').textContent).toContain('Mark 2 deleted');
    $('.pnx-ui-toast:last-child .pnx-ui-btn').click();
    expect(pins().map((p) => p.textContent)).toEqual(['1', '2', '3']);
  });

  it('selects on click, removes with Delete or Backspace, and Esc only deselects', () => {
    boot();
    addThree();
    pressOn(pins()[0]!);
    expect(pins()[0]?.classList.contains('is-selected')).toBe(true);
    key('Escape');
    expect(pins()[0]?.classList.contains('is-selected')).toBe(false);
    expect(pins()).toHaveLength(3);
    pressOn(pins()[0]!);
    key('Delete');
    expect(pins().map((p) => p.textContent)).toEqual(['2', '3']);
    expect($('.pnx-ui-toast:last-child .pnx-ui-btn').textContent).toBe('Undo');
    // Nothing is selected any more, so Backspace goes to the previous slide and not to a mark.
    key('Backspace');
    expect(pins()).toHaveLength(2);
    pressOn(pins()[1]!);
    key('Backspace');
    expect(pins().map((p) => p.textContent)).toEqual(['2']);
  });

  it('deselects when the click lands elsewhere', () => {
    boot();
    addThree();
    pressOn(pins()[0]!);
    pressOn($('.pnx-ui-notes-body'));
    expect(pins()[0]?.classList.contains('is-selected')).toBe(false);
  });

  it('removes through the context menu and by a long press', () => {
    const env = boot();
    addThree();
    pins()[0]?.dispatchEvent(
      new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 5, clientY: 6 }),
    );
    expect($('.pnx-ctx').textContent).toBe(en['mark.delete']);
    $('.pnx-ctx button').click();
    expect(pins().map((p) => p.textContent)).toEqual(['2', '3']);
    expect(document.querySelector('.pnx-ctx')).toBeNull();
    pressOn(pins()[0]!);
    env.clock.advance(300);
    expect(pins()).toHaveLength(2);
    env.clock.advance(400);
    expect(pins().map((p) => p.textContent)).toEqual(['3']);
  });

  it('shows a trash button on every row and clears one slide or everything, with undo', () => {
    boot();
    addThree();
    expect($$('.pnx-mdel')).toHaveLength(3);
    expect($('.pnx-mdel').getAttribute('aria-label')).toBe('Delete 1');
    $('.pnx-mdel').click();
    expect($$('.pnx-mrow')).toHaveLength(2);
    rowButton(en['marks.clearAll']).click();
    expect(pins()).toHaveLength(0);
    $('.pnx-ui-toast:last-child .pnx-ui-btn').click();
    expect(pins()).toHaveLength(2);
    rowButton(en['marks.clearSlide']).click();
    expect(pins()).toHaveLength(0);
  });

  it('reuses a freed number on the same slide until the slide is cleared', () => {
    boot();
    addThree();
    $$('.pnx-mark-x')[1]?.click();
    key('m');
    drop(700, 400);
    key('Escape');
    expect(pins().map((p) => p.textContent)).toEqual(['1', '2', '3']);
    rowButton(en['marks.clearSlide']).click();
    key('m');
    drop(100, 100);
    expect(pins().map((p) => p.textContent)).toEqual(['1']);
  });

  it('tells the deck at once', () => {
    const env = boot();
    const peer = createSession({
      deckId: 'testdeck',
      id: 'peer',
      limits: { total: 3, steps: [2, 2, 2] },
      clock: env.clock,
      transports: selectTransports({ channel: (n) => new FakeChannel(n) }, 'testdeck'),
    });
    addThree();
    expect(visibleMarks(peer.state(), 0)).toHaveLength(3);
    $$('.pnx-mark-x')[0]?.click();
    expect(visibleMarks(peer.state(), 0).map((m) => m.n)).toEqual([2, 3]);
    peer.close();
  });

  it('lets the pen and the marks tool leave a mark alone', () => {
    boot();
    addThree();
    key('d');
    pressOn(pins()[0]!);
    expect($$('.pnx-preview-current .pnx-stroke')).toHaveLength(0);
    key('m');
    pressOn(pins()[0]!);
    expect(pins()).toHaveLength(3);
  });
});
