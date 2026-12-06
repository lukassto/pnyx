import { mkdir, readFile, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { connect, data, textOf } from './helpers/client';
import type { Connected } from './helpers/client';
import { realWorkspace } from './helpers/real-services';

let session: Connected | undefined;
afterEach(async () => {
  await session?.close();
  session = undefined;
});

async function open() {
  const ws = await realWorkspace();
  session = await connect(ws.services);
  const call = (name: string, args: Record<string, unknown> = {}) =>
    session?.client.callTool({ name, arguments: args }) ?? Promise.reject(new Error('no session'));
  return { ...ws, call };
}

describe('real services in a temporary workspace', () => {
  it('runs init, get, apply and validate end to end', async () => {
    const { root, call } = await open();
    const init = await call('deck_new', { dir: 'talk', title: 'My talk' });
    expect(init.isError, textOf(init)).toBeFalsy();
    // The files are { path, bytes } like in deck_build, never bare paths.
    const created = data(init).files as { path: string; bytes: number }[];
    expect(created.map((f) => f.path)).toContain('talk/deck.md');
    expect(created.every((f) => f.bytes >= 0)).toBe(true);
    const first = await call('deck_get', { deck: 'talk' });
    expect(first.isError, textOf(first)).toBeFalsy();
    const ids = (data(first).slides as { id: string }[]).map((s) => s.id);
    const applied = await call('deck_apply', {
      deck: 'talk',
      operations: [{ op: 'setNotes', target: ids[0], notes: 'A cue for the first slide.' }],
    });
    expect(applied.isError, textOf(applied)).toBeFalsy();
    expect(await readFile(join(root, 'talk/deck.md'), 'utf8')).toContain(
      'A cue for the first slide.',
    );
    const valid = await call('deck_validate', { deck: 'talk' });
    expect(valid.structuredContent).toMatchObject({ valid: true });
    const layouts = await call('deck_catalog', { deck: 'talk', sections: ['layouts', 'icons'] });
    expect((data(layouts).layouts as { type: string }[]).map((l) => l.type)).toContain('title');
    expect(data(layouts).icons).toContain('rocket');
    const templates = await call('deck_templates');
    expect((data(templates).templates as { name: string }[]).length).toBeGreaterThan(0);
  });

  it('stores the brief from deck_new and returns it from deck_get', async () => {
    const { call } = await open();
    const init = await call('deck_new', {
      dir: 'talk',
      request: 'A talk about build times.',
      look: 'Calm and dark',
    });
    expect(init.isError, textOf(init)).toBeFalsy();
    const got = await call('deck_get', { deck: 'talk' });
    expect(data(got).brief).toEqual({
      request: 'A talk about build times.',
      look: 'Calm and dark',
    });
  });

  it('refuses paths outside the workspace root', async () => {
    const { call } = await open();
    for (const deck of ['../outside', '/etc/passwd', 'a/../../outside/deck.md']) {
      const result = await call('deck_get', { deck });
      expect(result.isError, deck).toBe(true);
      expect(textOf(result), deck).toMatch(/\[E_FS_OUTSIDE_ROOT\]/);
    }
    const init = await call('deck_new', { dir: '../escape' });
    expect(textOf(init)).toMatch(/\[E_FS_OUTSIDE_ROOT\]/);
  });

  it('refuses a symbolic link that leaves the root, for reads and for writes', async () => {
    const { root, call } = await open();
    const outside = join(root, '..', `outside-${Date.now()}`);
    await mkdir(outside, { recursive: true });
    await writeFile(join(outside, 'deck.md'), '---\ntitle: Secret\n---\n');
    await symlink(outside, join(root, 'link'));
    const read = await call('deck_get', { deck: 'link' });
    expect(textOf(read)).toMatch(/\[E_FS_SYMLINK_ESCAPE\]/);
    const write = await call('deck_new', { dir: 'link/new' });
    expect(textOf(write)).toMatch(/\[E_FS_SYMLINK_ESCAPE\]/);
    const resource = await session?.client.readResource({ uri: 'pnyx://deck/link' });
    expect(JSON.stringify(resource)).toContain('E_FS_SYMLINK_ESCAPE');
  });
});
