import { describe, expect, it } from 'vitest';
import type { LayoutFiles } from '../../../src/logic/layout-files';
import { type MyLayouts, readLayouts, writeLayouts } from '../../../src/logic/my-layouts';
import { createSettings } from '../../../src/logic/settings';
import { createLayoutStore } from '../../../src/speaker/layouts/store';
import { memoryStorage } from '../../helpers/fakes';
import { fakeFiles } from '../../helpers/layout-files';

const TREE = { v: 1, root: { area: ['current', 'notes'], tabs: true } };

function setup(local?: MyLayouts) {
  const storage = memoryStorage();
  const settings = createSettings(storage, 'deck-a');
  if (local) settings.set('myLayouts', writeLayouts(local));
  const failures: string[] = [];
  const store = createLayoutStore({
    settings,
    project: { id: 'deck-a', name: 'Review' },
    failed: (k) => void failures.push(k),
  });
  return { store, settings, failures };
}

const flush = async (): Promise<void> => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

describe('layout store', () => {
  it('keeps layouts in the browser until the files are attached', async () => {
    const { store, settings } = setup();
    const l = { items: [{ id: 'a', name: 'A', tree: TREE as never }], default: null };
    store.write(l);
    expect(readLayouts(settings.get('myLayouts')).items).toHaveLength(1);
    expect(store.mode()).toBe('browser');
    expect(store.dir('user')).toBeNull();
    const srv = fakeFiles({ user: { 'talk.pnyx': { name: 'Talk', id: 'l1', tree: TREE } } });
    expect(await store.attach(srv.files)).toBe(true);
    expect(store.mode()).toBe('files');
    expect(store.list().items.map((i) => i.name)).toEqual(['Talk']);
    expect(store.dir('user')).toBe('~/u/');
  });

  it('writes a change to the files, and reads them again after a failure', async () => {
    const { store, failures } = setup();
    const srv = fakeFiles({ user: { 'talk.pnyx': { name: 'Talk', id: 'l1', tree: TREE } } });
    await store.attach(srv.files);
    const talk = store.list().items[0]!;
    store.write({ items: [{ ...talk, name: 'Big room' }], default: 'l1' });
    expect(store.list().items[0]?.meta?.path).toBe('~/u/big-room.pnyx');
    await flush();
    expect([...srv.dirs.user.keys()]).toEqual(['big-room.pnyx']);
    expect(srv.dirs.user.get('big-room.pnyx')?.name).toBe('Big room');
    srv.fail();
    store.write({ items: [], default: null });
    expect(store.list().items).toEqual([]);
    await flush();
    expect(failures).toEqual(['network']);
    expect(store.list().items.map((i) => i.name)).toEqual(['Big room']);
  });

  it('keeps the default and the time of use in the browser', async () => {
    const { store } = setup();
    const srv = fakeFiles({ user: { 'talk.pnyx': { name: 'Talk', id: 'l1', tree: TREE } } });
    await store.attach(srv.files);
    const talk = store.list().items[0]!;
    store.write({ items: [{ ...talk, meta: { ...talk.meta, used: 42 } }], default: 'l1' });
    await flush();
    expect(srv.log).toEqual([]);
    const again = setup();
    // A second page over the same storage sees the same default.
    const shared = createLayoutStore({
      settings: again.settings,
      project: { id: 'deck-a', name: 'Review' },
      failed: () => undefined,
    });
    again.settings.set('layoutFiles', JSON.stringify({ default: 'l1', used: { l1: 42 } }));
    await shared.attach(srv.files);
    expect(shared.list().default).toBe('l1');
    expect(shared.list().items[0]?.meta?.used).toBe(42);
  });

  it('migrates the browser layouts of the user and this project, and keeps the others', async () => {
    const mk = (id: string, name: string, scope: string, project = '') => ({
      id,
      name,
      tree: TREE as never,
      meta: { scope, project, speaker: true },
    });
    const { store, settings } = setup({
      items: [
        mk('a', 'Mine', 'user'),
        mk('b', 'Here', 'project', 'deck-a'),
        mk('c', 'Away', 'project', 'deck-z'),
      ],
      default: 'a',
    });
    const srv = fakeFiles({ user: { 'mine.pnyx': { name: 'Mine', id: 'old', tree: TREE } } });
    await store.attach(srv.files);
    expect(store.pending().map((i) => i.id)).toEqual(['a', 'b']);
    srv.fail();
    expect(await store.migrate()).toEqual({ saved: 1, failed: 1 });
    expect(readLayouts(settings.get('myLayouts')).items.map((i) => i.id)).toEqual(['a', 'c']);
    expect(await store.migrate()).toEqual({ saved: 1, failed: 0 });
    expect([...srv.dirs.user.keys()].sort()).toEqual(['mine-2.pnyx', 'mine.pnyx']);
    expect([...srv.dirs.project.keys()]).toEqual(['here.pnyx']);
    expect(readLayouts(settings.get('myLayouts')).items.map((i) => i.id)).toEqual(['c']);
    expect(store.list().default).toBe('a');
    expect(store.pending()).toEqual([]);
  });

  it('stays in the browser when the server does not answer', async () => {
    const { store } = setup();
    const files: LayoutFiles = {
      list: () => Promise.resolve(null),
      change: () => Promise.resolve({ ok: true }),
    };
    expect(await store.attach(files)).toBe(false);
    expect(store.mode()).toBe('browser');
  });
});
