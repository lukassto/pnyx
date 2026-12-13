// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { en } from '../../../src/messages/en';
import { nudgeItem, placeItem } from '../../../src/speaker/settings/bar';
import { parseSlideTime } from '../../../src/speaker/settings/budgets';
import { ROWS, SUBS, TABS, descKey, labelKey, tabKey } from '../../../src/speaker/settings/rows';
import { matchesRow, settingsIndex } from '../../../src/speaker/settings/search';
import { testUi } from './helpers';

const keys = new Set(Object.keys(en));
const byId = (id: string) => ROWS.find((r) => r.id === id)!;

describe('the settings row model', () => {
  it('gives every tab rows and every row its strings', () => {
    for (const [tab] of TABS) {
      expect(
        ROWS.some((r) => r.tab === tab),
        tab,
      ).toBe(true);
      expect(keys.has(tabKey(tab)), tab).toBe(true);
    }
    for (const s of SUBS)
      expect(
        ROWS.some((r) => r.sub === s),
        s,
      ).toBe(true);
    for (const r of ROWS) {
      expect(keys.has(labelKey(r)), r.id).toBe(true);
      const dk = descKey(r);
      if (dk) expect(keys.has(dk), dk).toBe(true);
      for (const [, k] of r.opts ?? []) expect(keys.has(k), k).toBe(true);
    }
    expect(new Set(ROWS.map((r) => r.id)).size).toBe(ROWS.length);
  });

  it('maps preferences to the store of the page and the look to the product settings', () => {
    expect(byId('density').src).toEqual({ s: 'pref', id: 'density' });
    expect(byId('pStyle').src).toEqual({ s: 'set', id: 'pointerStyle' });
    expect(byId('hlStrength').src).toEqual({ s: 'set', id: 'hlOpacity' });
    expect(byId('cue_ask').src).toEqual({ s: 'cue', k: 'ask' });
    expect(byId('duration').src).toEqual({ s: 'duration' });
  });

  it('lists every row for the command palette with its tab', () => {
    const { ui } = testUi();
    const index = settingsIndex(ui);
    expect(index).toHaveLength(ROWS.length);
    expect(index.find((e) => e.id === 'notesSize')).toMatchObject({
      tab: 'appearance',
      tabLabel: 'Appearance',
      label: 'Notes text size',
    });
    expect(index.find((e) => e.id === 'lTrail')?.label).toBe('Laser: Trail');
  });
});

describe('the settings search', () => {
  it('matches every word in label, description and tab', () => {
    const { ui } = testUi();
    const hits = (q: string) => ROWS.filter((r) => matchesRow(ui, r, q)).map((r) => r.id);
    expect(hits('notes size')).toContain('notesSize');
    expect(hits('laser glow')).toEqual(['lTrail']);
    expect(hits('laser trail')).toEqual(['pTrail', 'lTrail']);
    expect(hits('nothing like this')).toEqual([]);
  });

  it('lists what differs from the defaults for @modified, in both stores', () => {
    const { ui } = testUi();
    const modified = () => ROWS.filter((r) => matchesRow(ui, r, '@modified')).map((r) => r.id);
    expect(modified()).toEqual([]);
    ui.prefs.set('density', 'compact');
    ui.settings.set('pointerStyle', 'dot');
    ui.prefs.set('cues', { ...ui.prefs.get('cues'), time: { h: 1, c: 0.1 } });
    expect(modified()).toEqual(['density', 'pStyle', 'cue_time']);
  });
});

describe('slide times and bar items', () => {
  it('reads minutes, m:ss and cue durations', () => {
    expect(parseSlideTime('2:30')).toBe(150);
    expect(parseSlideTime('3')).toBe(180);
    expect(parseSlideTime('90s')).toBe(90);
    expect(parseSlideTime(' 1m 30s ')).toBe(90);
    expect(parseSlideTime('')).toBeNull();
    expect(parseSlideTime('soon')).toBeNull();
  });

  it('places and nudges items across zones', () => {
    const bar = { start: ['a', 'b'], center: ['c'], end: ['d'], off: ['e'] };
    expect(placeItem(bar, 'e', 'center', 0)).toEqual({
      start: ['a', 'b'],
      center: ['e', 'c'],
      end: ['d'],
      off: [],
    });
    expect(nudgeItem(bar, 'a', 1)?.start).toEqual(['b', 'a']);
    expect(nudgeItem(bar, 'c', -1)).toMatchObject({ start: ['a', 'b', 'c'], center: [] });
    expect(nudgeItem(bar, 'b', 1)).toMatchObject({ start: ['a'], center: ['b', 'c'] });
    expect(nudgeItem(bar, 'a', -1)).toBeNull();
    expect(nudgeItem(bar, 'e', 1)).toBeNull();
  });
});
