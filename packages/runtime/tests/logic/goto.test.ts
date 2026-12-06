import { describe, expect, it } from 'vitest';
import { EMPTY_GOTO, dropDigit, gotoTarget, pushDigit } from '../../src/logic/goto';
import { mapKey } from '../../src/logic/keys';
import { DEFAULT_LOOK, PROFILES, profileOf } from '../../src/logic/look';
import { gridLayout } from '../../src/logic/grid';
import { DEFAULT_LOCAL } from '../../src/logic/presenter';
import { createSettings } from '../../src/logic/settings';
import { memoryStorage } from '../helpers/fakes';

describe('go to slide by number', () => {
  it('collects digits, restarts after the timeout and caps at the digits of the last slide', () => {
    let b = pushDigit(EMPTY_GOTO, 1, 1000, 16);
    b = pushDigit(b, 2, 1500, 16);
    expect(b.digits).toBe('12');
    expect(pushDigit(b, 3, 1600, 16).digits).toBe('12');
    expect(pushDigit(b, 7, 5000, 16).digits).toBe('7');
    expect(pushDigit(EMPTY_GOTO, 4, 0, 9).digits).toBe('4');
  });
  it('names the target: clamped to the deck, none for zero or empty', () => {
    expect(gotoTarget({ digits: '12', at: 0 }, 16)).toBe(11);
    expect(gotoTarget({ digits: '99', at: 0 }, 16)).toBe(15);
    expect(gotoTarget({ digits: '0', at: 0 }, 16)).toBeNull();
    expect(gotoTarget(EMPTY_GOTO, 16)).toBeNull();
  });
  it('drops the last digit with Backspace', () => {
    expect(dropDigit({ digits: '12', at: 0 }, 5).digits).toBe('1');
    expect(dropDigit({ digits: '1', at: 0 }, 5)).toBe(EMPTY_GOTO);
  });
  it('maps digits on both pages, keeps 1 to 4 as colours on the speaker page and tags Enter', () => {
    expect(mapKey({ key: '7' }, 'deck')).toEqual({ t: 'digit', d: 7 });
    expect(mapKey({ key: '1' }, 'deck')).toEqual({ t: 'digit', d: 1 });
    expect(mapKey({ key: '0' }, 'notes')).toEqual({ t: 'digit', d: 0 });
    expect(mapKey({ key: '2' }, 'notes')).toEqual({ t: 'color', index: 1 });
    expect(mapKey({ key: 'Enter' }, 'deck')).toEqual({ t: 'nav', to: 'next', via: 'enter' });
    expect(mapKey({ key: 'Backspace' }, 'notes')).toMatchObject({ to: 'prev', via: 'backspace' });
    expect(mapKey({ key: 'ArrowRight' }, 'deck')).toEqual({ t: 'nav', to: 'next' });
  });
});

describe('defaults of the presenter UX', () => {
  it('uses a large pointer, a medium one for Laptop and an extra large one for Projector', () => {
    expect(DEFAULT_LOOK.pointerSize).toBe('large');
    expect(PROFILES.laptop.pointerSize).toBe('medium');
    expect(PROFILES.projector.pointerSize).toBe('xl');
    expect(profileOf({ ...DEFAULT_LOOK, ...PROFILES.projector })).toBe('projector');
  });
  it('keeps click to advance off and remembers the last slide', () => {
    expect(DEFAULT_LOCAL.clickAdvance).toBe('off');
    expect(DEFAULT_LOCAL.rememberSlide).toBe('on');
  });
  it('allows notes up to 56 px, keeps 24 px as the default and clamps beyond', () => {
    const storage = memoryStorage();
    const s = createSettings(storage, 'd');
    expect(s.get('font') * 16).toBe(24);
    storage.map.set('pnyx:font', '3.5');
    expect(s.get('font') * 16).toBe(56);
    storage.map.set('pnyx:font', '9');
    expect(s.get('font') * 16).toBe(56);
    storage.map.set('pnyx:font', '0.2');
    expect(Math.round(s.get('font') * 16)).toBe(14);
    expect(s.get('mirrorMarks')).toBe('on');
  });
  it('leaves room for a caption under each overview thumbnail', () => {
    const plain = gridLayout(9, 1200, 800, 16 / 9);
    const withCaption = gridLayout(9, 1200, 800, 16 / 9, 28);
    expect(withCaption.cellW).toBeLessThan(plain.cellW);
    expect(withCaption.rows * (withCaption.cellH + 28)).toBeLessThanOrEqual(800);
  });
});
