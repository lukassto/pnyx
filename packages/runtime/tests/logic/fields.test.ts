import { describe, expect, it } from 'vitest';
import { DEFAULTS } from '../../src/config/defaults';
import { fieldValue, keyOfField } from '../../src/logic/fields';
import { LOOK_FIELDS, LOOK_NUMBERS, PEN_COLORS, TRAIL_DOTS } from '../../src/logic/look';
import { DEFAULT_LOCAL, LOCAL_FIELDS, blankMode, delaySec } from '../../src/logic/presenter';
import { SETTINGS } from '../../src/logic/settings';
import { uiMessages } from '../../src/messages';
import { valueLabel } from '../../src/notes/settings-look';

const ALL = [...LOOK_FIELDS, ...LOCAL_FIELDS];

describe('the settings tables', () => {
  it('give every field a listed default, a unique id and a unique storage key', () => {
    for (const f of ALL) expect(fieldValue(f, f.fallback), f.id).toBe(f.fallback);
    expect(new Set(ALL.map((f) => f.id)).size).toBe(ALL.length);
    const keys = Object.values(SETTINGS).map((d) => `${d.scope}:${d.key}`);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keyOfField('penColor1')).toBe('pen-color1');
  });
  it('keep palette fields on the palette and number tables on listed values', () => {
    const names = Object.keys(DEFAULTS.palette);
    for (const f of ALL.filter((x) => x.palette)) expect(f.values, f.id).toEqual(names);
    for (const [id, n] of Object.entries(LOOK_NUMBERS)) {
      const f = LOOK_FIELDS.find((x) => x.id === id)!;
      expect(Object.keys(n.of).sort(), id).toEqual([...f.values].sort());
    }
    expect(Object.keys(TRAIL_DOTS).sort()).toEqual(
      [...LOOK_FIELDS.find((f) => f.id === 'laserTrail')!.values].sort(),
    );
    expect(PEN_COLORS).toHaveLength(DEFAULTS.penSlots);
    expect(Object.keys(DEFAULTS.smoothing)).toEqual([
      ...LOCAL_FIELDS.find((f) => f.id === 'smoothing')!.values,
    ]);
  });
  it('have a label for every row and every value in en, de and ru', () => {
    for (const lang of ['en', 'de', 'ru']) {
      const cat = uiMessages(lang);
      const t = (k: string, v?: Record<string, string | number>): string => {
        const text = (cat as Record<string, string | undefined>)[k];
        expect(text, `${lang} ${k}`).toBeTypeOf('string');
        return (text ?? '').replace(/\{(\w+)\}/g, (_, n: string) => String(v?.[n]));
      };
      for (const f of ALL) {
        t(`set.${f.id}`);
        for (const v of f.palette === true ? [] : f.values)
          expect(valueLabel(t, f.id, v).trim(), `${f.id}.${v}`).not.toBe('');
      }
    }
  });
  it('keeps the presenter defaults and the helpers', () => {
    expect(DEFAULT_LOCAL.startView).toBe('auto');
    expect(delaySec('never')).toBeNull();
    expect(delaySec('5')).toBe(5);
    expect(blankMode('black', 'black')).toBe('black');
    expect(blankMode('black', 'white')).toBe('white');
    expect(blankMode('white', 'white')).toBe('black');
  });
});
