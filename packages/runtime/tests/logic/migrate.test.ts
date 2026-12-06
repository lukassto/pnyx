import { describe, expect, it } from 'vitest';
import { oldKeyWrites } from '../../src/logic/migrate';
import { createSettings } from '../../src/logic/settings';
import { memoryStorage } from '../helpers/fakes';

const store = (init: Record<string, string>) => {
  const s = memoryStorage() as ReturnType<typeof memoryStorage> & { removeItem(k: string): void };
  s.removeItem = (k) => void s.map.delete(k);
  for (const [k, v] of Object.entries(init)) s.map.set(k, v);
  return s;
};

describe('migration of earlier settings', () => {
  it('turns laser, pen, highlighter and cursor into their new keys and removes the old ones', () => {
    const s = store({
      'pnyx:laser': '{"color":"magenta","size":60}',
      'pnyx:pen': '{"colors":["blue","bad","good","yellow"],"size":9}',
      'pnyx:hl': '{"size":20}',
      'pnyx:cursor': 'always',
    });
    const settings = createSettings(s, 'd');
    expect(settings.get('laserColor')).toBe('magenta');
    expect(settings.get('laserSize')).toBe('xl');
    expect(settings.get('penColor1')).toBe('blue');
    expect(settings.get('penColor4')).toBe('yellow');
    expect(settings.get('penWidth')).toBe('thick');
    expect(settings.get('hlWidth')).toBe('thin');
    expect(settings.get('cursorHide')).toBe('never');
    for (const k of ['laser', 'pen', 'hl', 'cursor']) expect(s.map.has(`pnyx:${k}`)).toBe(false);
    // Values equal to the default are not stored, so the reset arrow stays hidden.
    expect(s.map.has('pnyx:pen-color2')).toBe(false);
  });
  it('lets a key that is already set win and ignores broken old values', () => {
    const read = (m: Record<string, string>) => (k: string) => m[k] ?? null;
    const keyOf = (id: string) => `pnyx:${id}`;
    expect(
      oldKeyWrites(
        read({ 'pnyx:laser': '{"color":"red"}', 'pnyx:laser-color': 'blue' }),
        'pnyx',
        keyOf,
      ),
    ).toEqual([['pnyx:laser', null]]);
    expect(oldKeyWrites(read({ 'pnyx:pen': '[1]', 'pnyx:hl': '{' }), 'pnyx', keyOf)).toEqual([
      ['pnyx:pen', null],
      ['pnyx:hl', null],
    ]);
    expect(oldKeyWrites(read({ 'pnyx:cursor': 'never' }), 'pnyx', keyOf)).toContainEqual([
      'pnyx:cursorHide',
      '1',
    ]);
    expect(oldKeyWrites(read({}), 'pnyx', keyOf)).toEqual([]);
  });
});
