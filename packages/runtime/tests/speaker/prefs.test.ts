import { describe, expect, it } from 'vitest';
import { DEFAULT_PREFS, readPrefs, validPref, withFixedBar } from '../../src/speaker/logic/prefs';
import {
  LEGACY_DROPPED,
  PREFS_VERSION,
  PREFS_VERSION_KEY,
  createPrefStore,
  loadPrefs,
  prefsKey,
} from '../../src/speaker/logic/prefs-store';
import { deckPrefs, urlPrefs } from '../../src/speaker/logic/presets';

const memory = (init: Record<string, string> = {}) => {
  const m = new Map(Object.entries(init));
  return {
    m,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
};

describe('speaker preferences', () => {
  it('validates each key against its kind', () => {
    expect(validPref('theme', 'paper')).toBe('paper');
    expect(validPref('theme', 'neon')).toBeNull();
    expect(validPref('nextCount', 9)).toBeNull();
    expect(validPref('tips', 'yes')).toBeNull();
    expect(validPref('accent', { h: 10, c: 0.1 })).toEqual({ h: 10, c: 0.1, l: null });
    expect(validPref('overrides', { 2: -1 })).toBeNull();
    expect(validPref('pins', ['a', 1])).toBeNull();
  });

  it('keeps valid stored keys and defaults the rest', () => {
    const p = readPrefs({ theme: 'midnight', nextCount: 'many', unknown: 1 });
    expect(p.theme).toBe('midnight');
    expect(p.nextCount).toBe(DEFAULT_PREFS.nextCount);
  });

  it('always shows the timer and the layout chip in the bar', () => {
    const p = withFixedBar({
      ...DEFAULT_PREFS,
      bar: { start: ['title'], center: [], end: [], off: ['timer', 'layout', 'pace'] },
    });
    expect(p.bar.start).toContain('layout');
    expect(p.bar.center[0]).toBe('timer');
    expect(p.bar.off).toEqual(['pace']);
  });
});

describe('versioned storage', () => {
  it('drops the legacy arrangement on the first load and writes the version', () => {
    const r = loadPrefs(() => null);
    expect(r.dropLegacy).toBe(true);
    expect(r.writes).toContainEqual([PREFS_VERSION_KEY, String(PREFS_VERSION)]);
  });

  it('keeps the look and drops the arrangement of an older version', () => {
    const old = {
      theme: 'paper',
      accent: { h: 30, c: 0.1 },
      timerMode: 'clock',
      bar: { start: ['counter'] },
      tree: { v: 1 },
    };
    const store: Record<string, string> = {
      [PREFS_VERSION_KEY]: '7',
      [prefsKey(7)]: JSON.stringify(old),
    };
    const r7 = loadPrefs((k) => store[k] ?? null);
    expect(r7.prefs.theme).toBe('paper');
    expect(r7.prefs.accent.h).toBe(30);
    expect(r7.prefs.timerMode).toBe(DEFAULT_PREFS.timerMode);
    expect(r7.prefs.bar).toEqual(DEFAULT_PREFS.bar);
    expect(r7.prefs.tree).toBeNull();
    expect(r7.dropLegacy).toBe(false);
    expect(r7.writes).toContainEqual([prefsKey(7), null]);
  });

  it('stores only changed keys and tells listeners', () => {
    const s = memory();
    const dropped: string[] = [];
    const store = createPrefStore(s, (ids) => dropped.push(...ids));
    expect(dropped).toEqual([...LEGACY_DROPPED]);
    const seen: string[] = [];
    store.subscribe((id) => seen.push(id));
    expect(store.set('theme', 'paper')).toBe('graphite');
    expect(store.set('theme', 'paper')).toBeUndefined();
    expect(JSON.parse(s.m.get(prefsKey(PREFS_VERSION))!)).toEqual({ theme: 'paper' });
    expect(store.modified('theme')).toBe(true);
    expect(seen).toEqual(['theme']);
    const again = createPrefStore(s, () => dropped.push('again'));
    expect(again.get('theme')).toBe('paper');
    expect(dropped).not.toContain('again');
  });

  it('reads values of the address without storing them until one of them changes', () => {
    const s = memory();
    const store = createPrefStore(s, () => undefined, { layoutId: 'mark', tree: null });
    expect(store.get('layoutId')).toBe('mark');
    store.set('theme', 'paper');
    expect(JSON.parse(s.m.get(prefsKey(PREFS_VERSION))!)).toEqual({ theme: 'paper' });
    expect(createPrefStore(s, () => undefined).get('layoutId')).not.toBe('mark');
    expect(store.set('tree', null)).toBeNull();
    expect(JSON.parse(s.m.get(prefsKey(PREFS_VERSION))!)).toMatchObject({ layoutId: 'mark' });
    expect(store.set('tree', null)).toBeUndefined();
  });

  it('takes a built-in layout from ?layout= and ignores other names', () => {
    expect(urlPrefs('?layout=notes-only')).toEqual({ layoutId: 'notes-only', tree: null });
    expect(urlPrefs('?layout=nope')).toEqual({});
    expect(urlPrefs('')).toEqual({});
  });

  it('turns the presenter block of a deck into a layout and a notes size in pixels', () => {
    expect(deckPrefs({ layout: 'mark', notesSize: 1.5 })).toEqual({
      layoutId: 'mark',
      tree: null,
      notesSize: 24,
    });
    expect(deckPrefs({ layout: 'nope' })).toEqual({});
    expect(deckPrefs(undefined)).toEqual({});
    expect(deckPrefs({ side: 'left' })).toEqual({});
    const right = deckPrefs({ side: 'right' });
    expect(right.layoutId).toBe('notes-first');
    expect(right.tree).not.toBeNull();
  });

  it('uses a suggestion of the deck only where the presenter chose nothing, and stores none', () => {
    const s = memory();
    const first = createPrefStore(s, () => undefined, {}, { layoutId: 'mark', tree: null });
    expect(first.get('layoutId')).toBe('mark');
    first.set('theme', 'paper');
    expect(JSON.parse(s.m.get(prefsKey(PREFS_VERSION))!)).toEqual({ theme: 'paper' });
    first.set('layoutId', 'balanced');
    const again = createPrefStore(s, () => undefined, {}, { layoutId: 'mark', tree: null });
    expect(again.get('layoutId')).toBe('balanced');
    const address = createPrefStore(
      s,
      () => undefined,
      { layoutId: 'stage', tree: null },
      { layoutId: 'mark' },
    );
    expect(address.get('layoutId')).toBe('stage');
  });

  it('survives storage that throws', () => {
    const bad = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    const store = createPrefStore(bad, () => undefined);
    store.set('density', 'compact');
    expect(store.get('density')).toBe('compact');
  });
});
