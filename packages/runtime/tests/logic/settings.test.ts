import { describe, expect, it } from 'vitest';
import { createSettings, motionOff } from '../../src/logic/settings';
import { resetOps } from '../../src/notes/settings-reset';
import { memoryStorage } from '../helpers/fakes';

const make = () => {
  const storage = memoryStorage() as ReturnType<typeof memoryStorage> & {
    removeItem(k: string): void;
  };
  storage.removeItem = (k) => void storage.map.delete(k);
  return { storage, s: createSettings(storage, 'deck1') };
};

describe('settings', () => {
  it('returns defaults and stores under the documented keys', () => {
    const { storage, s } = make();
    expect(s.get('font')).toBe(1.5);
    expect(s.get('mirrorMarks')).toBe('on');
    expect(s.get('timerMode')).toBe('both');
    s.set('font', 1.8);
    s.set('mirrorMarks', 'off');
    s.set('timerMode', 'remaining');
    expect(storage.map.get('pnyx:font')).toBe('1.8');
    expect(storage.map.get('pnyx:deck1:mirror-marks')).toBe('off');
    expect(storage.map.get('pnyx:timer-mode')).toBe('remaining');
    expect(s.keyOf('penWidth')).toBe('pnyx:pen-width');
    expect(s.keyOf('startView')).toBe('pnyx:start-view');
    expect(s.keyOf('mirrorDraw')).toBe('pnyx:deck1:mirror-draw');
  });
  it('clamps numbers and falls back for invalid stored values', () => {
    const { storage, s } = make();
    storage.map.set('pnyx:font', '99');
    expect(s.get('font')).toBe(3.5);
    storage.map.set('pnyx:font', 'abc');
    expect(s.get('font')).toBe(1.5);
    storage.map.set('pnyx:timer-mode', 'weird');
    expect(s.get('timerMode')).toBe('both');
    storage.map.set('pnyx:pen-width', 'huge');
    expect(s.get('penWidth')).toBe('normal');
    storage.map.set('pnyx:start-view', 'split');
    expect(s.get('startView')).toBe('split');
  });
  it('resets one setting and all, and undo restores them', () => {
    const { s } = make();
    s.set('font', 2);
    s.set('pacing', 'off');
    const ops = resetOps(s);
    expect(ops.isDefault('font')).toBe(false);
    const before = ops.reset('font');
    expect(s.get('font')).toBe(1.5);
    expect(before).toBe('2');
    const all = ops.resetAll();
    expect(s.get('pacing')).toBe('on');
    ops.restore({ ...all, font: before ?? '' });
    expect(s.get('pacing')).toBe('off');
    expect(s.get('font')).toBe(2);
  });
  it('tells listeners about local and foreign changes', () => {
    const { storage, s } = make();
    const seen: (string | null)[] = [];
    s.subscribe((id) => seen.push(id));
    s.set('motion', 'on');
    storage.map.set('pnyx:deck1:mirror-draw', 'off');
    s.refresh('pnyx:deck1:mirror-draw');
    s.refresh('other-key');
    s.refresh(null);
    expect(seen).toEqual(['motion', 'mirrorDraw', null]);
  });
  it('works without storage and when storage throws', () => {
    const s = createSettings(null, 'd');
    s.set('font', 2);
    expect(s.get('font')).toBe(1.5);
    const bad = createSettings(
      {
        getItem: () => {
          throw new Error('blocked');
        },
        setItem: () => {
          throw new Error('blocked');
        },
      },
      'd',
    );
    bad.set('font', 2);
    expect(bad.get('font')).toBe(1.5);
  });
  it('decides when animations are off', () => {
    expect(motionOff('auto', true, false)).toBe(true);
    expect(motionOff('auto', false, false)).toBe(false);
    expect(motionOff('on', false, false)).toBe(true);
    expect(motionOff('off', true, false)).toBe(false);
    expect(motionOff('off', true, true)).toBe(true);
  });
});
