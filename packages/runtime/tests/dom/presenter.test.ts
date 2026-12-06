// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { bootNotes } from '../../src/notes/main';
import { bootDeck } from '../../src/deck/main';
import { createSession } from '../../src/logic/session';
import { createDrawOps } from '../../src/logic/session-draw';
import { selectTransports } from '../../src/logic/transport';
import { FakeChannel } from '../helpers/fakes';
import { track, stopNow, $, $$, boot, drop, en, useNotesPage } from '../helpers/presenter-page';
import { deckMarkup, key, makeEnv, notesMarkup, ptr } from '../helpers/page';

useNotesPage();

describe('mark mode', () => {
  it('shows the hint pill, the armed button, a ghost pin and the hover box with feedback', () => {
    boot();
    expect($('.pnx-hint').hidden).toBe(true);
    key('m');
    expect($('.pnx-hint').hidden).toBe(false);
    expect($('.pnx-hint').textContent).toContain(en['mark.hint']);
    expect($('.pnx-hint').textContent).toContain('Esc');
    expect($('.pnx-tool[data-tool="mark"]').classList.contains('is-on')).toBe(true);
    ptr($('.pnx-preview-current .pnx-viewport'), 'pointermove', 300, 200);
    expect($('.pnx-ghost').hidden).toBe(false);
    expect($('.pnx-ghost').style.getPropertyValue('--x')).toBe('30%');
    key('Escape');
    expect($('.pnx-hint').hidden).toBe(true);
    expect($('.pnx-ghost').hidden).toBe(true);
  });
  it('drops a numbered pin on empty space with a toast and a list row, and asks for no note', () => {
    boot();
    key('m');
    drop(300, 225);
    const pin = $('.pnx-preview-current .pnx-mark-pin');
    expect(pin.textContent).toBe('1');
    expect(pin.style.getPropertyValue('--x')).toBe('30%');
    expect(parseFloat(pin.style.getPropertyValue('--y'))).toBeCloseTo(40, 0);
    expect($('.pnx-toast').textContent).toContain('Mark 1 added');
    expect($('.pnx-toast-action').textContent).toBe('Undo');
    expect(document.querySelector('.pnx-bubble, .pnx-bubble-input, .pnx-idea-row')).toBeNull();
    expect(
      document.querySelectorAll('.pnx-pane-marks input[type="text"], .pnx-preview-current input'),
    ).toHaveLength(0);
    expect($('.pnx-count').textContent).toBe('1');
    expect($$('.pnx-mrow')).toHaveLength(1);
  });
  it('draws a box on drag and numbers it', () => {
    boot();
    key('m');
    const vp = $('.pnx-preview-current .pnx-viewport');
    ptr(vp, 'pointerdown', 200, 100);
    ptr(vp, 'pointermove', 600, 400);
    expect($('.pnx-region').hidden).toBe(false);
    expect($('.pnx-region .pnx-tag').textContent).toBe('1');
    ptr(vp, 'pointerup', 600, 400);
    const box = $('.pnx-preview-current .pnx-mark-box');
    expect(box.querySelector('b')?.textContent).toBe('1');
    expect(box.style.getPropertyValue('--w')).toBe('40%');
    expect($('.pnx-region').hidden).toBe(true);
  });
  it('keeps the mark after a reload and shows the block name in the list', () => {
    const env = boot();
    key('m');
    drop(300, 225);
    env.clock.advance(300);
    const kept = env.storage.map.get('pnyx:testdeck:marks');
    expect(kept).toBeDefined();
    stopNow();
    FakeChannel.hubs.clear();
    const again = makeEnv(notesMarkup());
    again.storage.setItem('pnyx:testdeck:marks', kept!);
    track(bootNotes(again)!);
    expect($('.pnx-preview-current .pnx-mark-pin').textContent).toBe('1');
    expect($('.pnx-mtext').textContent).toBe(en['mark.pin']);
    key('ArrowRight');
    key('ArrowRight');
    key('ArrowRight');
    expect($$('.pnx-preview-current .pnx-mark')).toHaveLength(0);
  });
  it('deletes through the row with an undo that restores the same number', () => {
    boot();
    key('m');
    drop(300, 225);
    key('Escape');
    $('.pnx-mdel').click();
    expect($$('.pnx-preview-current .pnx-mark')).toHaveLength(0);
    expect($('.pnx-toast').textContent).toContain('Mark 1 deleted');
    $('.pnx-toast-action').click();
    expect($('.pnx-preview-current .pnx-mark-pin').textContent).toBe('1');
  });
  it('removes a focused pin with Delete and does not go to the previous slide on Backspace', () => {
    boot();
    for (let i = 0; i < 3; i++) key('ArrowRight');
    key('m');
    drop(300, 225);
    key('Escape');
    key('Escape');
    const pin = $('.pnx-preview-current .pnx-mark-pin');
    pin.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true }),
    );
    expect($$('.pnx-preview-current .pnx-mark')).toHaveLength(0);
    expect($('.pnx-caption-text').textContent).toContain('Now 2 /');
  });
  it('links a pin and its row on hover', () => {
    boot();
    key('m');
    drop(300, 225);
    key('Escape');
    key('Escape');
    const pin = $('.pnx-preview-current .pnx-mark-pin');
    pin.dispatchEvent(new MouseEvent('pointerover', { bubbles: true }));
    expect(pin.hasAttribute('data-hover')).toBe(true);
    expect($('.pnx-mrow').hasAttribute('data-hover')).toBe(true);
    expect($('.pnx-overlay').hasAttribute('data-dim')).toBe(true);
    $('.pnx-mrow').dispatchEvent(new MouseEvent('pointerleave'));
    expect($('.pnx-overlay').hasAttribute('data-dim')).toBe(false);
  });
  it('hides the marks on the preview with X and clears them from a menu with undo', () => {
    boot();
    key('m');
    drop(300, 225);
    key('Escape');
    key('Escape');
    key('x');
    expect($$('.pnx-preview-current .pnx-mark')).toHaveLength(0);
    key('x');
    expect($$('.pnx-preview-current .pnx-mark')).toHaveLength(1);
    $$('.pnx-mtools .pnx-btn')[2]!.click();
    expect($$('.pnx-preview-current .pnx-mark')).toHaveLength(0);
    $('.pnx-toast-action').click();
    expect($$('.pnx-preview-current .pnx-mark')).toHaveLength(1);
  });
  it('keeps marks when the drawings are cleared', () => {
    boot();
    key('m');
    drop(300, 225);
    key('Escape');
    key('Escape');
    key('c');
    expect($$('.pnx-preview-current .pnx-mark')).toHaveLength(1);
  });
});

describe('what the deck page shows', () => {
  it('shows marks by default and hides them when the settings say private', () => {
    const env = makeEnv(deckMarkup());
    track(bootDeck(env, { print: false, isStatic: true, reduced: false })!.destroy);
    const peer = createSession({
      deckId: 'testdeck',
      id: 'peer',
      limits: { total: 3, steps: [2, 2, 2] },
      clock: env.clock,
      transports: selectTransports({ channel: (n) => new FakeChannel(n) }, 'testdeck'),
      draw: createDrawOps,
    });
    peer.addMark(0, { kind: 'pin', a: [0.3, 0.4], b: [0.3, 0.4], text: 'secret' });
    peer.addStroke(0, 'pen', 0, [0.1, 0.1, 0.9, 0.9]);
    const marks = (): number => $$('.pnx-stage > .pnx-overlay .pnx-mark').length;
    const strokes = (): number => $$('.pnx-stage > .pnx-overlay .pnx-stroke').length;
    expect([marks(), strokes()]).toEqual([1, 1]);
    env.storage.setItem('pnyx:testdeck:mirror-marks', 'off');
    window.dispatchEvent(new StorageEvent('storage', { key: 'pnyx:testdeck:mirror-marks' }));
    expect([marks(), strokes()]).toEqual([0, 1]);
    env.storage.setItem('pnyx:testdeck:mirror-draw', 'off');
    window.dispatchEvent(new StorageEvent('storage', { key: 'pnyx:testdeck:mirror-draw' }));
    expect([marks(), strokes()]).toEqual([0, 0]);
    env.storage.setItem('pnyx:testdeck:mirror-marks', 'on');
    window.dispatchEvent(new StorageEvent('storage', { key: 'pnyx:testdeck:mirror-marks' }));
    expect(marks()).toBe(1);
  });
  it('gives the pointer its colour and size from the settings', () => {
    const env = makeEnv(deckMarkup());
    // An earlier version stored the laser as one JSON object: it moves to the new keys at start.
    env.storage.setItem('pnyx:laser', '{"color":"magenta","size":40}');
    track(bootDeck(env, { print: false, isStatic: true, reduced: false })!.destroy);
    const o = $('.pnx-stage > .pnx-overlay');
    expect(document.documentElement.style.getPropertyValue('--pnx-laser-s')).toBe('44');
    expect(o.style.getPropertyValue('--pnx-laser-c')).toBe('#d4249c');
    expect(env.storage.map.has('pnyx:laser')).toBe(false);
  });
});
