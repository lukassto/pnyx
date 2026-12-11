import { describe, expect, it } from 'vitest';
import {
  LAYOUT_IDS,
  MEMBERS,
  PRESETS,
  PRESET_NAMES,
  SPLIT,
  deckDefaults,
  fitSplitX,
  keepsPanel,
  MODES,
  isMode,
  matchPreset,
  nextPreset,
  stepSplit,
  urlLayout,
} from '../../src/logic/layout';
import { LOCAL_FIELDS } from '../../src/logic/presenter';
import { createSettings } from '../../src/logic/settings';
import { memoryStorage } from '../helpers/fakes';

describe('presets', () => {
  it('are valid values of the table rows they write', () => {
    for (const name of PRESET_NAMES)
      for (const id of MEMBERS)
        expect(LOCAL_FIELDS.find((f) => f.id === id)?.values, `${name} ${id}`).toContain(
          PRESETS[name][id],
        );
  });
  it('keep at least one panel on and differ from each other', () => {
    for (const name of PRESET_NAMES) {
      const p = PRESETS[name];
      expect([p.showCurrent, p.nextPreview, p.showNotes]).toContain('on');
    }
    const seen = new Set(PRESET_NAMES.map((n) => JSON.stringify(PRESETS[n])));
    expect(seen.size).toBe(PRESET_NAMES.length);
  });
  it('have a table row for every id of the layout group, Notes first as the default arrangement', () => {
    const ids = LOCAL_FIELDS.filter((f) => f.group === 'layout').map((f) => f.id);
    // The docked tree is JSON, not a value of the table, so it is listed under the other settings.
    expect([...ids].sort()).toEqual(
      LAYOUT_IDS.filter((id) => id !== 'dock' && id !== 'minimized').sort(),
    );
    expect(LOCAL_FIELDS.find((f) => f.id === 'layout')?.fallback).toBe('notes-first');
    for (const id of MEMBERS)
      expect(LOCAL_FIELDS.find((f) => f.id === id)?.fallback).toBe(PRESETS.balanced[id]);
  });
  it('are found again from their values, and a changed value means custom', () => {
    for (const name of PRESET_NAMES.filter((n) => !isMode(n)))
      expect(matchPreset((id) => PRESETS[name][id])).toBe(name);
    expect(matchPreset((id) => (id === 'splitX' ? '50' : PRESETS.balanced[id]))).toBe('custom');
  });
  it('never turn values into a mode, which is only chosen by name', () => {
    for (const mode of MODES) expect(matchPreset((id) => PRESETS[mode][id])).toBe('custom');
    expect(isMode('mark')).toBe(true);
    expect(isMode('balanced')).toBe(false);
  });
  it('cycle in order, the two modes first, and go from custom to the first', () => {
    expect(nextPreset('notes-first')).toBe('mark');
    expect(nextPreset('mark')).toBe('balanced');
    expect(nextPreset('balanced')).toBe('stage');
    expect(nextPreset('notes-only')).toBe('notes-first');
    expect(nextPreset('custom')).toBe('notes-first');
  });
});

describe('splits', () => {
  it('step on the grid of 5 and stop at the limits', () => {
    expect(stepSplit(65, 1, 1, SPLIT.xMin, SPLIT.xMax)).toBe(70);
    expect(stepSplit(65, -1, 2, SPLIT.xMin, SPLIT.xMax)).toBe(55);
    expect(stepSplit(75, 1, 1, SPLIT.xMin, SPLIT.xMax)).toBe(75);
    expect(stepSplit(30, -1, 1, SPLIT.xMin, SPLIT.xMax)).toBe(30);
    expect(stepSplit(63, 1, 1, SPLIT.yMin, SPLIT.yMax)).toBe(60);
  });
  it('fit the width: the columns keep their minimum, and a wide window changes nothing', () => {
    expect(fitSplitX(65, 1920)).toBe(65);
    expect(fitSplitX(30, 1920)).toBe(30);
    // 1000 px: the preview needs 36 percent, the side column 30, so 70 is the most.
    expect(fitSplitX(75, 1000)).toBe(70);
    expect(fitSplitX(30, 1000)).toBe(40);
    expect(fitSplitX(66, 1920)).toBe(65);
  });
  it('refuse to switch off the last panel', () => {
    const on = { showCurrent: 'off', nextPreview: 'on', showNotes: 'off' } as const;
    expect(keepsPanel((p) => on[p], 'nextPreview', 'off')).toBe(false);
    expect(keepsPanel((p) => on[p], 'showNotes', 'on')).toBe(true);
  });
});

describe('where a layout value comes from', () => {
  const make = (deck = {}, once = {}) => {
    const storage = memoryStorage();
    return { storage, s: createSettings(storage, 'd', deck, once) };
  };
  it('reads the deck suggestion, the stored value over it, and the address over both', () => {
    const deck = deckDefaults({ layout: 'notes', side: 'right', notesSize: 2 });
    const { s } = make(deck);
    expect(s.get('layout')).toBe('notes');
    expect(s.get('splitX')).toBe('40');
    expect(s.get('previewSide')).toBe('right');
    expect(s.get('font')).toBe(2);
    expect(s.raw('splitX')).toBeNull();
    s.write('splitX', '55');
    expect(s.get('splitX')).toBe('55');
    const once = make(deck, urlLayout('?layout=preview')).s;
    expect(once.get('splitX')).toBe('75');
    once.write('splitX', '50');
    expect(once.get('splitX')).toBe('50');
    expect(once.get('splitY')).toBe('40');
    expect(once.raw('splitY')).toBeNull();
  });
  it('never stores the deck suggestion or the address, and ignores a bad value', () => {
    const { storage, s } = make(deckDefaults({ layout: 'next' }), urlLayout('?layout=notes'));
    expect(s.get('showCurrent')).toBe('on');
    expect(s.get('splitX')).toBe('40');
    expect(storage.map.size).toBe(0);
    expect(urlLayout('?layout=wide')).toEqual({});
    expect(urlLayout('?layout=custom')).toEqual({});
    expect(deckDefaults(undefined)).toEqual({});
    const bad = make({ splitX: '99' }).s;
    expect(bad.get('splitX')).toBe('65');
  });
  it('lets a reset of one value go back to the deck suggestion', () => {
    const { s } = make(deckDefaults({ layout: 'notes' }));
    s.write('splitX', '55');
    s.write('splitX', null);
    expect(s.get('splitX')).toBe('40');
  });
});
