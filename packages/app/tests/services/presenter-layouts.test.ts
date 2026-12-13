import { serializePnyxFile } from '@pnyx/core';
import { describe, expect, it } from 'vitest';
import { createLayoutFiles } from '../../src/services/layout-files';
import { createLayoutHandlers } from '../../src/services/presenter-layouts';
import { memoryLayoutFiles } from '../../src/testing/layout-files';
import { memoryFs, textOf } from '../../src/testing/memory-fs';

const LAYOUT = {
  name: 'Rehearsal',
  id: 'l1',
  tree: { v: 1, root: { area: ['current', 'notes'], tabs: true } },
  dock: 'bottom',
};
const fileOf = (payload: Record<string, unknown>): string => {
  const text = serializePnyxFile('presenter-layout', payload);
  if (!text.ok) throw new Error('bad fixture');
  return text.value;
};

describe('presenter layout handlers', () => {
  it('lists both scopes, reports unreadable files and skips foreign names', async () => {
    const files = memoryLayoutFiles({
      user: { 'rehearsal.pnyx': fileOf(LAYOUT), 'broken.pnyx': '{"pnyx":"marks","v":1}' },
      project: { 'talk.pnyx': fileOf({ ...LAYOUT, name: 'Talk', id: 'l2' }), 'Notes.txt': 'x' },
    });
    const reply = await createLayoutHandlers(files).list();
    expect(reply.status).toBe(200);
    const body = reply.body as {
      dirs: Record<string, string | null>;
      items: { scope: string; file: string; layout: { name: string } }[];
      invalid: { file: string; code: string }[];
    };
    expect(body.items.map((i) => `${i.scope}/${i.file}/${i.layout.name}`)).toEqual([
      'user/rehearsal.pnyx/Rehearsal',
      'project/talk.pnyx/Talk',
    ]);
    expect(body.invalid).toEqual([
      { scope: 'user', file: 'broken.pnyx', code: 'E_FILE_KIND_MISMATCH' },
    ]);
    expect(body.dirs.user).toContain('presenter-layouts');
  });

  it('writes through the core schema and refuses an invalid layout', async () => {
    const files = memoryLayoutFiles();
    const h = createLayoutHandlers(files);
    const made = await h.change({ op: 'write', scope: 'project', file: 'a.pnyx', layout: LAYOUT });
    expect(made).toEqual({ status: 200, body: { scope: 'project', file: 'a.pnyx' } });
    expect(files.files.project.get('a.pnyx')).toContain('"pnyx": "presenter-layout"');
    const again = await h.change({ op: 'write', scope: 'project', file: 'a.pnyx', layout: LAYOUT });
    expect(again.status).toBe(409);
    const over = await h.change({
      op: 'write',
      scope: 'project',
      file: 'a.pnyx',
      layout: { ...LAYOUT, name: 'Other' },
      replace: true,
    });
    expect(over.status).toBe(200);
    const bad = await h.change({
      op: 'write',
      scope: 'user',
      file: 'b.pnyx',
      layout: { ...LAYOUT, tree: { v: 1, root: { area: ['slides'] } } },
    });
    expect(bad.status).toBe(422);
    expect(files.files.user.has('b.pnyx')).toBe(false);
  });

  it('refuses paths, other names and unknown operations before any file is touched', async () => {
    const files = memoryLayoutFiles();
    const h = createLayoutHandlers(files);
    for (const file of ['../x.pnyx', 'a/b.pnyx', '.pnyx', 'A.pnyx', 'x.json', '%2e%2e.pnyx']) {
      const r = await h.change({ op: 'write', scope: 'user', file, layout: LAYOUT });
      expect(r.status, file).toBe(400);
    }
    expect((await h.change({ op: 'chmod', scope: 'user', file: 'a.pnyx' })).status).toBe(400);
    expect((await h.change({ op: 'delete', scope: 'elsewhere', file: 'a.pnyx' })).status).toBe(400);
    expect(files.files.user.size + files.files.project.size).toBe(0);
  });

  it('renames, moves between scopes and deletes, never over an existing file', async () => {
    const files = memoryLayoutFiles({
      user: { 'a.pnyx': fileOf(LAYOUT), 'b.pnyx': fileOf({ ...LAYOUT, id: 'l3' }) },
    });
    const h = createLayoutHandlers(files);
    expect(
      (await h.change({ op: 'rename', scope: 'user', file: 'a.pnyx', to: 'b.pnyx' })).status,
    ).toBe(409);
    expect(
      (await h.change({ op: 'rename', scope: 'user', file: 'a.pnyx', to: 'c.pnyx' })).status,
    ).toBe(200);
    expect([...files.files.user.keys()].sort()).toEqual(['b.pnyx', 'c.pnyx']);
    expect(
      (await h.change({ op: 'move', scope: 'user', file: 'c.pnyx', to: 'project' })).status,
    ).toBe(200);
    expect(files.files.project.has('c.pnyx')).toBe(true);
    expect(files.files.user.has('c.pnyx')).toBe(false);
    expect((await h.change({ op: 'delete', scope: 'user', file: 'zz.pnyx' })).status).toBe(404);
    expect((await h.change({ op: 'delete', scope: 'project', file: 'c.pnyx' })).status).toBe(200);
    expect(files.files.project.size).toBe(0);
  });

  it('has no user scope without a home folder', async () => {
    const h = createLayoutHandlers(memoryLayoutFiles({ noUser: true }));
    const r = await h.change({ op: 'write', scope: 'user', file: 'a.pnyx', layout: LAYOUT });
    expect(r.status).toBe(404);
    const list = (await h.list()).body as { dirs: { user: string | null } };
    expect(list.dirs.user).toBeNull();
  });

  it('refuses a file that is far too large', async () => {
    const files = memoryLayoutFiles({ user: { 'big.pnyx': ' '.repeat(40_000) + fileOf(LAYOUT) } });
    const body = (await createLayoutHandlers(files).list()).body as { invalid: { code: string }[] };
    expect(body.invalid[0]?.code).toBe('E_FS_TOO_LARGE');
  });
});

describe('layout folders on confined file systems', () => {
  it('keeps project files next to the deck and user files in their own folder', async () => {
    const project = memoryFs({}, '/p');
    const user = memoryFs({}, '/home/a/.config/pnyx/presenter-layouts');
    const files = createLayoutFiles({ user, project, deckDir: 'talks', home: '/home/a' });
    expect(files.where('user')).toBe('~/.config/pnyx/presenter-layouts/');
    expect(files.where('project')).toBe('./talks/presenter-layouts/');
    expect((await files.list('project')).ok && (await files.list('project'))).toMatchObject({
      value: [],
    });
    await files.write('project', 'a.pnyx', 'x');
    await files.write('user', 'b.pnyx', 'y');
    expect(textOf(project, 'talks/presenter-layouts/a.pnyx')).toBe('x');
    expect(textOf(user, 'b.pnyx')).toBe('y');
    expect((await files.list('project')).ok && (await files.list('project'))).toMatchObject({
      value: ['a.pnyx'],
    });
    expect((await files.read('project', '../deck.md')).ok).toBe(false);
    expect(await files.exists('user', '../../x.pnyx')).toBe(false);
  });
  it('has no user folder when none is given', () => {
    const files = createLayoutFiles({ project: memoryFs(), deckDir: '.' });
    expect(files.has('user')).toBe(false);
    expect(files.where('project')).toBe('./presenter-layouts/');
  });
});
