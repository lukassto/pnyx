import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fail } from '@pnyx/core';
import { afterEach, describe, expect, it } from 'vitest';
import { connect, data, textOf } from './helpers/client';
import type { Connected } from './helpers/client';
import { realWorkspace } from './helpers/real-services';

let session: Connected | undefined;
afterEach(async () => {
  await session?.close();
  session = undefined;
});

const noBrowser = {
  launch: () =>
    Promise.resolve(
      fail([
        { severity: 'error' as const, code: 'E_CLI_DEP_BROWSER', message: 'no browser', path: '' },
      ]),
    ),
  probe: () => Promise.resolve({ playwright: false, chromium: false, detail: '' }),
};

async function open() {
  const ws = await realWorkspace({ browser: noBrowser });
  session = await connect(ws.services);
  const call = (name: string, args: Record<string, unknown> = {}) =>
    session?.client.callTool({ name, arguments: args }) ?? Promise.reject(new Error('no session'));
  await call('deck_new', { dir: 'talk' });
  return { ...ws, call };
}

describe('tools over the real app services', () => {
  it('builds a single file without a browser with the lint gate off', async () => {
    const { call } = await open();
    const built = await call('deck_build', { deck: 'talk', noLint: true });
    expect(built.isError, textOf(built)).toBeFalsy();
    expect(data(built)).toMatchObject({ output: 'talk/dist', lint: 'off' });
    expect((data(built).files as { path: string }[]).map((f) => f.path)).toContain('index.html');
  });

  it('says what is missing when slide images need a browser', async () => {
    const { call } = await open();
    const result = await call('deck_render', { deck: 'talk' });
    expect(result.isError).toBe(true);
    expect(textOf(result)).toMatch(/^\[E_MCP_NO_BROWSER\]/);
    expect(textOf(result)).toContain('E_CLI_DEP_BROWSER');
  });

  it('runs validate with the browser lint requested and reports whether it ran', async () => {
    const { call } = await open();
    const result = await call('deck_validate', { deck: 'talk', browser: true });
    expect(result.isError, textOf(result)).toBeFalsy();
    expect(typeof data(result).browserLint).toBe('boolean');
  });

  it('shows one template and rejects an unknown one with a teaching error', async () => {
    const { call } = await open();
    const one = await call('deck_templates', { name: 'blank' });
    expect(data(one).template).toMatchObject({ name: 'blank', origin: 'builtin' });
    const missing = await call('deck_templates', { name: 'nope' });
    expect(textOf(missing)).toMatch(/^\[E_MCP_TEMPLATE_UNKNOWN\]/);
  });

  it('applies operations to a deck of a nested folder and finds the slide by id', async () => {
    const { call } = await open();
    const got = await call('deck_get', { deck: 'talk/deck.md', include: 'source' });
    expect(data(got).source).toContain('::: title');
    const ids = (data(got).slides as { id: string }[]).map((s) => s.id);
    const bad = await call('deck_get', { deck: 'talk', slides: ['missing'] });
    expect(textOf(bad)).toContain(ids[0]);
  });

  it('reports schema findings and leaves the browser lint for later', async () => {
    const { call, root } = await open();
    const file = join(root, 'talk/deck.md');
    await writeFile(
      file,
      (await readFile(file, 'utf8')).replace('::: title', '::: title\ncolour: red'),
    );
    const result = await call('deck_validate', { deck: 'talk', browser: true });
    expect(result.isError, textOf(result)).toBeFalsy();
    const codes = (data(result).problems as { code: string; path: string }[]).map(
      (p) => `${p.code} ${p.path}`,
    );
    expect(data(result).valid).toBe(false);
    expect(new Set(codes).size).toBe(codes.length);
    expect(data(result).browserLint).toBe(false);
  });

  it('leaves the file alone on a dry run', async () => {
    const { call, root } = await open();
    const before = await readFile(join(root, 'talk/deck.md'), 'utf8');
    const got = await call('deck_get', { deck: 'talk' });
    const id = (data(got).slides as { id: string }[])[0]?.id;
    const result = await call('deck_apply', {
      deck: 'talk',
      dryRun: true,
      operations: [{ op: 'setNotes', target: id, notes: 'changed' }],
    });
    expect(data(result)).toMatchObject({ applied: false });
    expect(await readFile(join(root, 'talk/deck.md'), 'utf8')).toBe(before);
  });
});
