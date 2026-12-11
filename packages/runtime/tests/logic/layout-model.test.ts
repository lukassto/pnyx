import { describe, expect, it } from 'vitest';
import { movePanel } from '../../src/logic/dock';
import {
  effectiveTree,
  isDocked,
  offPanels,
  otherMode,
  readMemory,
  readTree,
} from '../../src/logic/layout-model';
import { PRESET_TREES, panelsOf } from '../../src/logic/layout-tree';
import { rankCommands, remember, type Command } from '../../src/logic/palette';
import { rowMatches } from '../../src/logic/settings-filter';
import type { SettingId } from '../../src/logic/settings';
import { badgeIcon, talkState } from '../../src/notes/tab-identity';

const values: Record<string, string> = {
  layout: 'notes-first',
  previewSide: 'left',
  splitX: '65',
  splitY: '35',
  showCurrent: 'on',
  nextPreview: 'on',
  showNotes: 'on',
  showTimer: 'on',
  showSlides: 'on',
  dock: '',
};
const getter =
  (over: Record<string, string> = {}) =>
  (id: SettingId): string =>
    over[id] ?? values[id] ?? '';

describe('the arrangement on the page', () => {
  it('draws a mode from its tree, mirrored when the preview is on the right', () => {
    expect(isDocked(getter())).toBe(true);
    expect(effectiveTree(getter())).toEqual(PRESET_TREES['notes-first']);
    expect(panelsOf(effectiveTree(getter({ previewSide: 'right' })).root)[0]).toBe('next');
    expect(isDocked(getter({ layout: 'balanced' }))).toBe(false);
  });
  it('prefers a stored tree, falls back on a broken one and leaves out what is off', () => {
    const moved = movePanel(PRESET_TREES.balanced, 'notes', null, 'left')!;
    const get = getter({ layout: 'custom', dock: JSON.stringify(moved) });
    expect(effectiveTree(get)).toEqual(moved);
    expect(readTree('{"v":2}')).toBeNull();
    expect(readTree('not json')).toBeNull();
    expect(isDocked(getter({ layout: 'balanced', dock: '{"v":1,"root":{}}' }))).toBe(false);
    expect(offPanels(getter({ showCurrent: 'off' }))).toEqual(['current', 'tools']);
    expect(panelsOf(effectiveTree(getter({ nextPreview: 'off' })).root)).not.toContain('next');
  });
  it('gives back a main panel that is on again but missing from the stored tree', () => {
    const without = { v: 1, root: { area: ['notes'] } };
    const tree = effectiveTree(getter({ layout: 'custom', dock: JSON.stringify(without) }));
    expect(panelsOf(tree.root)).toEqual(expect.arrayContaining(['notes', 'current', 'next']));
  });
  it('remembers a mode as a tree and a notes size, and flips between the two', () => {
    const raw = JSON.stringify({ tree: PRESET_TREES.mark, font: 2 });
    expect(readMemory(raw)).toEqual({ tree: PRESET_TREES.mark, font: 2 });
    expect(readMemory('{"tree":{},"font":2}')).toBeNull();
    expect(readMemory('')).toBeNull();
    expect(otherMode('notes-first')).toBe('mark');
    expect(otherMode('mark')).toBe('notes-first');
    expect(otherMode('balanced')).toBe('notes-first');
  });
});

describe('the command palette', () => {
  const cmd = (id: string, label: string, group = 'Layout'): Command => ({
    id,
    label,
    group,
    run: () => undefined,
  });
  const all = [
    cmd('a', 'Swap the sides'),
    cmd('b', 'Notes first'),
    cmd('c', 'Pen', 'Tools'),
    cmd('d', 'Größe der Notizen'),
  ];
  it('keeps the commands whose label or group has every word, best first', () => {
    expect(rankCommands(all, 'notes', []).map((c) => c.id)).toEqual(['b']);
    expect(rankCommands(all, 'tools', []).map((c) => c.id)).toEqual(['c']);
    expect(rankCommands(all, 'swap side', []).map((c) => c.id)).toEqual(['a']);
    expect(rankCommands(all, 'notizen', []).map((c) => c.id)).toEqual(['d']);
    expect(rankCommands(all, 'zzz', [])).toEqual([]);
  });
  it('lists the recent ones first while the query is empty, and remembers eight', () => {
    expect(rankCommands(all, '', ['c']).map((c) => c.id)).toEqual(['c', 'a', 'b', 'd']);
    let recent: string[] = [];
    for (let i = 0; i < 10; i++) recent = remember(recent, String(i));
    expect(recent).toHaveLength(8);
    expect(remember(recent, '5')[0]).toBe('5');
  });
});

describe('the settings search', () => {
  it('needs every word, ignores case and accents, and an empty query fits all', () => {
    expect(rowMatches('Marks Box outline Thin Normal Bold', 'box bold')).toBe(true);
    expect(rowMatches('Marks Box outline', 'pointer')).toBe(false);
    expect(rowMatches('Größe', 'grosse')).toBe(false);
    expect(rowMatches('Taille réglée', 'reglee')).toBe(true);
    expect(rowMatches('anything', '  ')).toBe(true);
  });
});

describe('the tab of the speaker page', () => {
  it('adds a dot to the icon and reads the talk from the timer classes', () => {
    const svg = "<svg viewBox='0 0 100 100'><rect/></svg>";
    const out = badgeIcon(svg, '#f00', '#fff');
    expect(out).toContain("<circle cx='74' cy='74' r='24' fill='#f00' stroke='#fff'");
    expect(out.endsWith('</svg>')).toBe(true);
    expect(badgeIcon('no svg', '#f00', '#fff')).toBe('no svg');
    const el = (...names: string[]) =>
      ({ classList: { contains: (n: string) => names.includes(n) } }) as unknown as Element;
    expect(talkState(el('is-ready'))).toBe('idle');
    expect(talkState(el('is-paused'))).toBe('paused');
    expect(talkState(el('is-over', 'is-paused'))).toBe('over');
    expect(talkState(el())).toBe('running');
  });
});
