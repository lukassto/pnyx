import { describe, expect, it } from 'vitest';
import {
  DEFAULT_LOOK,
  LOOK_FIELDS,
  PROFILES,
  exportLook,
  importLook,
  lookValue,
  onColour,
  profileOf,
  validLook,
} from '../../src/logic/look';
import { DEFAULT_LOCAL } from '../../src/logic/presenter';
import { PNYX_VERSION, readPnyx, writePnyx } from '../../src/logic/pnyx-file';
import { decode, encode } from '../../src/logic/codec';
import { createSettings, lookOf } from '../../src/logic/settings';
import { memoryStorage } from '../helpers/fakes';

describe('the look table', () => {
  it('has a valid default for every field', () => {
    for (const f of LOOK_FIELDS) expect(lookValue(f.id, f.fallback), f.id).toBe(f.fallback);
  });
  it('takes listed values and a typed colour only where the field allows it', () => {
    expect(lookValue('markColor', 'red')).toBe('red');
    expect(lookValue('markColor', '#d4249c')).toBe('#d4249c');
    for (const bad of ['#fff', 'red;x', 'url(x)', '#d4249cff', '', 5, null])
      expect(lookValue('markColor', bad), String(bad)).toBeNull();
    expect(lookValue('boxWidth', '#d4249c')).toBeNull();
    expect(lookValue('nope', 'x')).toBeNull();
  });
  it('picks a readable text colour for a typed colour', () => {
    expect(onColour('#ffffff')).toBe('#000');
    expect(onColour('#000000')).toBe('#fff');
  });
  it('fills missing fields and refuses a bad one', () => {
    expect(validLook({})).toEqual(DEFAULT_LOOK);
    expect(validLook({ pointerSize: 'xl' })?.pointerSize).toBe('xl');
    expect(validLook({ pointerSize: 'huge' })).toBeNull();
    expect(validLook([])).toBeNull();
  });
  it('names the profile a look matches', () => {
    expect(profileOf({ ...DEFAULT_LOOK, ...PROFILES.laptop })).toBe('laptop');
    expect(profileOf(DEFAULT_LOOK)).toBe('custom');
    expect(profileOf({ ...DEFAULT_LOOK, ...PROFILES.projector })).toBe('projector');
    expect(profileOf({ ...DEFAULT_LOOK, markColor: 'blue' })).toBe('custom');
  });
});

describe('the .pnyx container', () => {
  it('writes the container keys first, with LF and a final newline', () => {
    const text = writePnyx('marks', { deck: 'd' });
    expect(text).toBe(`{\n  "pnyx": "marks",\n  "v": ${PNYX_VERSION},\n  "deck": "d"\n}\n`);
  });
  it('reads its own kind and refuses other kinds, bad text and newer versions', () => {
    expect(readPnyx(writePnyx('settings', { a: 1 }), 'settings')).toEqual({
      ok: true,
      payload: { a: 1 },
    });
    expect(readPnyx(writePnyx('marks', {}), 'settings')).toEqual({ ok: false, issue: 'kind' });
    expect(readPnyx('{', 'settings')).toEqual({ ok: false, issue: 'json' });
    expect(readPnyx('[]', 'settings')).toEqual({ ok: false, issue: 'json' });
    expect(readPnyx('{"pnyx":"settings","v":2}', 'settings')).toEqual({
      ok: false,
      issue: 'newer',
    });
    expect(readPnyx('{"pnyx":"settings","v":0}', 'settings')).toEqual({
      ok: false,
      issue: 'version',
    });
    expect(readPnyx('{"pnyx":"settings"}', 'settings')).toEqual({ ok: false, issue: 'version' });
  });
});

describe('settings export and import', () => {
  const look = { ...DEFAULT_LOOK, markColor: '#2563eb', pointerStyle: 'ring' };
  it('round-trips a look through the file text', () => {
    const res = importLook(exportLook(look, { ...DEFAULT_LOCAL, density: 'compact' }));
    expect(res).toMatchObject({
      ok: true,
      look,
      local: { density: 'compact', smoothing: 'normal' },
    });
  });
  it('reads an export of the first round: six look values, the rest at the default', () => {
    const old = writePnyx('settings', {
      profile: 'projector',
      values: { markColor: 'magenta', boxWidth: 'bold', pointerFade: '5' },
    });
    expect(importLook(old)).toEqual({
      ok: true,
      look: { ...DEFAULT_LOOK, boxWidth: 'bold', pointerFade: '5' },
      local: {},
    });
  });
  it('takes presenter values and refuses a bad one by name', () => {
    const text = writePnyx('settings', { profile: 'custom', values: { startView: 'split' } });
    expect(importLook(text)).toMatchObject({ ok: true, local: { startView: 'split' } });
    const bad = writePnyx('settings', { profile: 'custom', values: { startView: 'wide' } });
    expect(importLook(bad)).toEqual({ ok: false, issue: 'values', field: 'startView' });
  });
  it('refuses a bad value and names it, and a bad profile or newer version', () => {
    const bad = writePnyx('settings', { profile: 'custom', values: { markColor: 'javascript:1' } });
    expect(importLook(bad)).toEqual({ ok: false, issue: 'values', field: 'markColor' });
    const unknown = writePnyx('settings', { profile: 'custom', values: { whatever: 'x' } });
    expect(importLook(unknown)).toMatchObject({ ok: false, field: 'whatever' });
    expect(importLook(writePnyx('settings', { profile: 'x', values: {} }))).toEqual({
      ok: false,
      issue: 'profile',
    });
    expect(importLook('{"pnyx":"settings","v":9,"profile":"laptop","values":{}}')).toEqual({
      ok: false,
      issue: 'newer',
    });
  });
});

describe('look in storage and on the wire', () => {
  it('stores each field under its own key and falls back on a bad stored value', () => {
    const storage = memoryStorage();
    const s = createSettings(storage, 'd');
    s.set('markColor', '#2563eb');
    expect(storage.map.get('pnyx:mark-color')).toBe('#2563eb');
    storage.map.set('pnyx:pointer-size', 'gigantic');
    expect(lookOf(s)).toEqual({ ...DEFAULT_LOOK, markColor: '#2563eb' });
  });
  it('travels in a look message that is validated on receipt', () => {
    const env = { v: 1 as const, d: 'd', id: 'a', n: 0, l: 0 };
    const text = encode({ ...env, k: 'look', look: { ...DEFAULT_LOOK, pointerTone: 'white' } });
    expect(decode(text, 'd')).toMatchObject({ k: 'look', look: { pointerTone: 'white' } });
    const bad = JSON.stringify({ ...env, k: 'look', look: { markColor: '<script>' } });
    expect(decode(bad, 'd')).toBeNull();
  });
});

describe('committed fixtures', () => {
  it('the settings fixture imports and the marks fixture opens as a container', async () => {
    const { readFileSync, writeFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const dir = join(import.meta.dirname, '../../../../e2e/fixtures');
    // PNYX_WRITE_DOCS=1 rewrites the fixture, like the reference page.
    if (process.env.PNYX_WRITE_DOCS === '1')
      writeFileSync(
        join(dir, 'settings.pnyx'),
        exportLook({ ...DEFAULT_LOOK, ...PROFILES.projector }),
      );
    const settings = readFileSync(join(dir, 'settings.pnyx'), 'utf8');
    expect(importLook(settings)).toMatchObject({
      ok: true,
      look: { boxWidth: 'bold', laserSize: 'large' },
    });
    expect(settings).toBe(exportLook({ ...DEFAULT_LOOK, ...PROFILES.projector }));
    const marks = readFileSync(join(dir, 'marks.pnyx'), 'utf8');
    expect(readPnyx(marks, 'marks').ok).toBe(true);
    expect(marks.endsWith('}\n')).toBe(true);
  });
});
