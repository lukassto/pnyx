import { describe, expect, it } from 'vitest';
import { NO_LAYOUTS, addLayout } from '../../../src/logic/my-layouts';
import { readMeta, toSaved, writeMeta } from '../../../src/speaker/layouts/adapt';
import {
  dirtyOf,
  entriesOf,
  filePath,
  noteRecent,
  sameTree,
  uniqueName,
  usedAgo,
} from '../../../src/speaker/layouts/logic';
import { type Label, switcherSections, windowSections } from '../../../src/speaker/layouts/lists';
import { PRESETS } from '../../../src/speaker/logic/presets';
import { withRatios } from '../../../src/speaker/logic/tree';

const mark = PRESETS.mark!;
const meta = (m: Record<string, unknown>) => writeMeta({ ...readMeta(m) });
const list = () => {
  let l = addLayout(NO_LAYOUTS, 'u', 'Lectern', toSaved(mark)!, meta({ scope: 'user', used: 30 }));
  l = addLayout(
    l,
    'p',
    'Workshop',
    toSaved(mark)!,
    meta({ scope: 'project', project: 'deck-a', used: 20 }),
  );
  l = addLayout(
    l,
    'o',
    'Remote talk',
    toSaved(mark)!,
    meta({ scope: 'project', project: 'deck-b', projectName: 'Website relaunch' }),
  );
  return l;
};
const label: Label = (e) => ({ name: e.name ?? e.id, desc: '' });

describe('layout entries', () => {
  it('sorts saved layouts into mine, this project and other projects', () => {
    const es = entriesOf(list(), 'deck-a');
    expect(es.filter((e) => e.kind === 'preset')).toHaveLength(Object.keys(PRESETS).length);
    expect(es.filter((e) => e.kind === 'mine').map((e) => [e.key, e.scope])).toEqual([
      ['my:u', 'user'],
      ['my:p', 'project'],
      ['my:o', 'other'],
    ]);
  });

  it('counts a changed tree or toolbar edge as dirty, not a rounding of the ratios', () => {
    const e = entriesOf(list(), 'deck-a').find((x) => x.key === 'my:u')!;
    expect(dirtyOf(e, mark, 'bottom')).toBe(false);
    expect(dirtyOf(e, mark, 'top')).toBe(true);
    expect(dirtyOf(e, withRatios(mark, '', [60, 40]), 'bottom')).toBe(true);
    expect(sameTree(mark, withRatios(mark, '', [70.01, 29.99]))).toBe(true);
    expect(dirtyOf(null, mark, 'bottom')).toBe(true);
    const preset = entriesOf(NO_LAYOUTS, 'x').find((x) => x.key === 'p:mark')!;
    expect(dirtyOf(preset, mark, 'left')).toBe(false);
  });

  it('keeps the recent list newest first, each once, within the limit', () => {
    let r: string[] = [];
    for (const k of ['a', 'b', 'c', 'a', 'd', 'e', 'f']) r = noteRecent(r, k, 5);
    expect(r).toEqual(['f', 'e', 'd', 'a', 'c']);
  });

  it('finds a free name ignoring case, and a path per scope', () => {
    expect(uniqueName(['Lectern', 'lectern 2'], 'LECTERN', 'My layout')).toBe('LECTERN 3');
    expect(uniqueName([], '  ', 'My layout')).toBe('My layout');
    expect(filePath('user', 'Big Room!')).toBe('~/.config/pnyx/presenter-layouts/big-room.pnyx');
    expect(filePath('project', 'x')).toBe('./presenter-layouts/x.pnyx');
    expect(filePath('other', 'x', 'Website relaunch')).toBe(
      '../website-relaunch/presenter-layouts/x.pnyx',
    );
  });

  it('says how long ago a layout was used', () => {
    const day = 86_400_000;
    expect(usedAgo(null, day * 10).k).toBe('never');
    expect(usedAgo(day * 10 - 5, day * 10).k).toBe('today');
    expect(usedAgo(day * 8.5, day * 10)).toEqual({ k: 'yesterday', n: 1 });
    expect(usedAgo(day, day * 10)).toEqual({ k: 'days', n: 9 });
  });
});

describe('the switcher and window lists', () => {
  it('lists pinned, recent within the limit, project, mine and built in, without other projects', () => {
    const entries = entriesOf(list(), 'deck-a');
    const secs = switcherSections(
      {
        entries,
        pins: ['p:mark'],
        recent: ['my:o', 'my:p', 'p:stage', 'p:mark', 'my:u'],
        query: '',
        recentShown: 2,
      },
      label,
    );
    expect(secs.map((s) => s.id)).toEqual(['pinned', 'recent', 'user', 'preset']);
    expect(secs[1]!.entries.map((e) => e.key)).toEqual(['my:p', 'p:stage']);
    expect(secs.flatMap((s) => s.entries).some((e) => e.key === 'my:o')).toBe(false);
    const found = switcherSections(
      { entries, pins: [], recent: [], query: 'remote', recentShown: 3 },
      label,
    );
    expect(found).toEqual([]);
  });

  it('shows layouts of other projects greyed out at the end, only for the filter All', () => {
    const entries = entriesOf(list(), 'deck-a');
    const all = windowSections(
      { entries, pins: [], filter: 'all', query: '', sort: 'recent' },
      label,
    );
    expect(all.map((s) => s.id)).toEqual(['project', 'user', 'preset', 'other']);
    expect(all.at(-1)!.entries.map((e) => e.key)).toEqual(['my:o']);
    const mine = windowSections(
      { entries, pins: [], filter: 'user', query: '', sort: 'name' },
      label,
    );
    expect(mine.map((s) => s.id)).toEqual(['user']);
  });
});
