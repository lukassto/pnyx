import { describe, expect, it } from 'vitest';
import { createLayoutFilesClient } from '../../src/edit/layout-files';
import { readFileList } from '../../src/logic/layout-files';

const json = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('layout files client', () => {
  it('lists through the path the server named and maps the change statuses', async () => {
    const seen: string[] = [];
    const answers = [
      json(200, { dirs: { user: null, project: './p/' }, items: [], invalid: [] }),
      json(200, {}),
      json(409, { error: 'exists' }),
      json(401, {}),
      null,
    ];
    const client = createLayoutFilesClient((path, init) => {
      seen.push(`${init.method ?? ''} ${path}`);
      return Promise.resolve(answers.shift() ?? null);
    }, '/__pnyx/layouts');
    expect(await client.list()).toEqual({
      dirs: { user: null, project: './p/' },
      items: [],
      invalid: [],
    });
    const c = { op: 'delete', scope: 'user', file: 'a.pnyx' } as const;
    expect(await client.change(c)).toEqual({ ok: true });
    expect(await client.change(c)).toEqual({ ok: false, kind: 'exists' });
    expect(await client.change(c)).toEqual({ ok: false, kind: 'auth' });
    expect(await client.change(c)).toEqual({ ok: false, kind: 'network' });
    expect(seen[0]).toBe('GET /__pnyx/layouts');
  });
  it('drops answers and entries of another shape', () => {
    expect(readFileList(null)).toBeNull();
    expect(readFileList({ dirs: { user: 1, project: 'p' }, items: [] })).toBeNull();
    const list = readFileList({
      dirs: { user: 'u', project: 'p' },
      items: [
        { scope: 'elsewhere', file: 'a', layout: {} },
        { scope: 'user', file: 'b.pnyx', layout: { name: 'B' } },
      ],
    });
    expect(list?.items).toEqual([{ scope: 'user', file: 'b.pnyx', layout: { name: 'B' } }]);
    expect(list?.invalid).toEqual([]);
  });
});
