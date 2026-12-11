import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SettingsPayload } from '../../src';
import { DeckMetaSchema } from '../../src/schema';
import { SETTING_VALUES } from '../../src/files/settings-values';

const doc = readFileSync(
  new URL('../../../../docs/reference/presenter-settings.md', import.meta.url),
  'utf8',
);

/** The id and listed values of every row of the look and presenter tables of the generated page. */
function tableRows(): [string, string[]][] {
  const tables = doc.split('## Look settings')[1]?.split('## Layout')[0] ?? '';
  const rows: [string, string[]][] = [];
  for (const line of tables.split('\n')) {
    const m = /^\| .+? \| `(\w+)` \| `[^`]+` \| (.+?) \| `[^`]+` \| /.exec(line);
    if (m?.[1] !== undefined && m[1] !== 'Id')
      rows.push([
        m[1],
        [...(m[2] ?? '').matchAll(/`([^`]+)`/g)]
          .map((x) => x[1] ?? '')
          .filter((v) => v !== '#rrggbb'),
      ]);
  }
  return rows;
}

describe('settings file schema', () => {
  it('lists exactly the ids and values the speaker page exports', () => {
    const rows = tableRows();
    expect(rows.length).toBeGreaterThan(40);
    expect(Object.keys(SETTING_VALUES)).toEqual(rows.map(([id]) => id));
    for (const [id, values] of rows) expect(SETTING_VALUES[id], id).toEqual(values);
  });
  it('accepts every listed value, the typed colour, and refuses anything else', () => {
    for (const [id, values] of tableRows())
      for (const v of values)
        expect(SettingsPayload.safeParse({ values: { [id]: v } }).success, `${id} ${v}`).toBe(true);
    expect(SettingsPayload.safeParse({ values: { markColor: '#a1b2c3' } }).success).toBe(true);
    expect(
      SettingsPayload.safeParse({ values: { density: 'compact', layout: 'custom' } }).success,
    ).toBe(true);
    expect(SettingsPayload.safeParse({ values: { splitX: '66' } }).success).toBe(false);
    expect(SettingsPayload.safeParse({ values: { density: 'huge' } }).success).toBe(false);
    expect(SettingsPayload.safeParse({ values: { nope: 'on' } }).success).toBe(false);
  });
  it('names the same presets as the presenter block of the deck', () => {
    const preset = tableRows().find(([id]) => id === 'layout')?.[1] ?? [];
    const options = DeckMetaSchema.shape.presenter.unwrap().shape.layout.unwrap().options;
    expect(preset.filter((v) => v !== 'custom')).toEqual(options);
  });
});

describe('presenter block of the deck', () => {
  const meta = (presenter: unknown): boolean =>
    DeckMetaSchema.safeParse({ title: 'A deck about arrangements', presenter }).success;
  it('takes a layout, a side and a notes size inside the range', () => {
    expect(meta({ layout: 'notes', side: 'right', notesSize: 2 })).toBe(true);
    expect(meta({})).toBe(true);
  });
  it('refuses an unknown layout, side, key or a size outside 0.9 to 3.5', () => {
    expect(meta({ layout: 'wide' })).toBe(false);
    expect(meta({ side: 'top' })).toBe(false);
    expect(meta({ notesSize: 4 })).toBe(false);
    expect(meta({ notesSize: 0.5 })).toBe(false);
    expect(meta({ other: 1 })).toBe(false);
  });
});
