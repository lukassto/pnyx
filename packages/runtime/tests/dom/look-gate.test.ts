// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { createMarksGate } from '../../src/deck/marks-gate';
import { createTrail } from '../../src/dom/trail';
import { applyLook } from '../../src/dom/look';
import { DEFAULT_LOOK, PROFILES } from '../../src/logic/look';
import type { Mark } from '../../src/logic/state';
import { fakeClock } from '../helpers/fakes';
import { makeEnv } from '../helpers/page';

const mark = (id: string, slide = 0): Mark => ({
  id,
  slide,
  kind: 'pin',
  x: 0.5,
  y: 0.5,
  x2: 0.5,
  y2: 0.5,
  n: 1,
  text: '',
  ref: '',
  done: false,
  l: 1,
});

describe('applyLook', () => {
  it('writes every field as an attribute and the numbers of a value as properties', () => {
    const html = document.createElement('html');
    applyLook(html, { ...DEFAULT_LOOK, ...PROFILES.projector, boxFill: 'medium' });
    expect(html.getAttribute('data-laserstyle')).toBeNull();
    expect(html.getAttribute('data-pinsize')).toBe('large');
    expect(html.getAttribute('data-progressbar')).toBe('on');
    expect(html.style.getPropertyValue('--pnx-pen-w')).toBe('9');
    expect(html.style.getPropertyValue('--pnx-laser-s')).toBe('44');
    expect(html.style.getPropertyValue('--pnx-pin-k')).toBe('1.4');
    expect(html.style.getPropertyValue('--pnx-fill')).toBe('24');
    expect(html.style.getPropertyValue('--pnx-hl-o')).toBe('0.5');
  });
  it('sets variables only for a typed marker colour', () => {
    const html = document.createElement('html');
    applyLook(html, { ...DEFAULT_LOOK, markColor: '#ffffff' });
    expect(html.style.getPropertyValue('--pnx-anno')).toBe('#ffffff');
    expect(html.style.getPropertyValue('--pnx-on-anno')).toBe('#000');
    applyLook(html, DEFAULT_LOOK);
    expect(html.style.getPropertyValue('--pnx-anno')).toBe('');
  });
});

describe('the marks the deck shows', () => {
  it('shows marks as they are while fade and clear are off', () => {
    const clock = fakeClock();
    const gate = createMarksGate(clock, () => undefined);
    gate.look({ markFade: 'off', markClear: 'off' });
    expect(gate.pick(0, [mark('a')])).toHaveLength(1);
    clock.advance(600_000);
    expect(gate.pick(0, [mark('a')])).toHaveLength(1);
  });
  it('hides a mark the set time after it was first shown and asks for a redraw then', () => {
    const clock = fakeClock();
    let redraws = 0;
    const gate = createMarksGate(clock, () => redraws++);
    gate.look({ markFade: '5', markClear: 'off' });
    expect(gate.pick(0, [mark('a')])).toHaveLength(1);
    clock.advance(3000);
    expect(gate.pick(0, [mark('a'), mark('b')])).toHaveLength(2);
    clock.advance(2000);
    expect(redraws).toBe(1);
    expect(gate.pick(0, [mark('a'), mark('b')]).map((m) => m.id)).toEqual(['b']);
    clock.advance(3000);
    expect(redraws).toBe(2);
    expect(gate.pick(0, [mark('a'), mark('b')])).toHaveLength(0);
  });
  it('keeps a faded mark gone when the slide comes back', () => {
    const clock = fakeClock();
    const gate = createMarksGate(clock, () => undefined);
    gate.look({ markFade: '5', markClear: 'off' });
    gate.pick(0, [mark('a')]);
    clock.advance(6000);
    expect(gate.pick(0, [mark('a')])).toHaveLength(0);
    gate.pick(1, []);
    expect(gate.pick(0, [mark('a')])).toHaveLength(0);
  });
  it('drops the marks of a slide the talk left when clearing on slide change is on', () => {
    const clock = fakeClock();
    const gate = createMarksGate(clock, () => undefined);
    gate.look({ markFade: 'off', markClear: 'on' });
    expect(gate.pick(0, [mark('a')])).toHaveLength(1);
    expect(gate.pick(0, [mark('a'), mark('b')])).toHaveLength(2);
    expect(gate.pick(1, [mark('c', 1)])).toHaveLength(1);
    expect(gate.pick(0, [mark('a'), mark('b')])).toHaveLength(0);
    expect(gate.pick(0, [mark('a'), mark('b'), mark('d')]).map((m) => m.id)).toEqual(['d']);
  });
});

describe('the pointer trail', () => {
  it('keeps a pool of dots that follows the size and shows the last spots', () => {
    const env = makeEnv('<div id="h"></div>');
    const host = document.getElementById('h')!;
    const trail = createTrail(env, host, 'pnx-trail');
    trail.push(0.1, 0.1);
    expect(host.children).toHaveLength(0);
    trail.size(3);
    expect(host.children).toHaveLength(3);
    for (const x of [0.1, 0.3, 0.5, 0.7]) trail.push(x, 0.5);
    const shown = [...host.children].filter((d) => !(d as HTMLElement).hidden);
    expect(shown).toHaveLength(3);
    expect((shown[0] as HTMLElement).style.getPropertyValue('--x')).toBe('50%');
    trail.clear();
    expect([...host.children].every((d) => (d as HTMLElement).hidden)).toBe(true);
    trail.size(1);
    expect(host.children).toHaveLength(1);
    trail.size(0);
    expect(host.children).toHaveLength(0);
  });
});
