import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createNodeFs } from '../../src/node/fs-node';

let dir = '';
let root = '';
let outside = '';
let linked = true;
beforeAll(() => {
  dir = mkdtempSync(path.join(tmpdir(), 'pnyx-fs-'));
  root = path.join(dir, 'project');
  outside = path.join(dir, 'outside');
  mkdirSync(root);
  mkdirSync(outside);
  writeFileSync(path.join(outside, 'secret.txt'), 'secret');
  writeFileSync(path.join(root, 'a.txt'), 'a');
  try {
    // A junction needs no privilege on Windows, a symlink to a file does.
    symlinkSync(outside, path.join(root, 'link'), 'junction');
    symlinkSync(path.join(outside, 'secret.txt'), path.join(root, 'file-link'));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EPERM') throw error;
    linked = false;
  }
});
afterAll(async () => {
  const { rm } = await import('node:fs/promises');
  await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

const code = (r: { ok: boolean; error?: readonly { code: string }[] }) =>
  r.ok ? 'ok' : r.error?.[0]?.code;

describe('createNodeFs confinement', () => {
  it('reads and writes inside the root', async () => {
    const fs = createNodeFs(root);
    expect(await fs.readText('a.txt')).toEqual({ ok: true, value: 'a' });
    expect((await fs.writeText('sub/dir/b.txt', 'b')).ok).toBe(true);
    expect(readFileSync(path.join(root, 'sub/dir/b.txt'), 'utf8')).toBe('b');
    expect(readdirSync(path.join(root, 'sub/dir')).filter((f) => f.endsWith('.tmp'))).toEqual([]);
  });

  it.each([
    '../outside/secret.txt',
    '..',
    'sub/../../outside/secret.txt',
    path.join('..', 'outside'),
  ])('refuses %s', async (p) => {
    const fs = createNodeFs(root);
    expect(code(await fs.readText(p))).toBe('E_FS_OUTSIDE_ROOT');
    expect(code(await fs.writeText(p, 'x'))).toBe('E_FS_OUTSIDE_ROOT');
  });

  it('refuses an absolute path outside and allows an absolute path inside', async () => {
    const fs = createNodeFs(root);
    expect(code(await fs.readText(path.join(outside, 'secret.txt')))).toBe('E_FS_OUTSIDE_ROOT');
    expect((await fs.readText(path.join(root, 'a.txt'))).ok).toBe(true);
  });

  it('refuses symlinks that lead out, for reads, writes and new files below them', async (ctx) => {
    if (!linked) ctx.skip();
    const fs = createNodeFs(root);
    expect(code(await fs.readText('file-link'))).toBe('E_FS_SYMLINK_ESCAPE');
    expect(code(await fs.readText('link/secret.txt'))).toBe('E_FS_SYMLINK_ESCAPE');
    expect(code(await fs.writeText('link/new.txt', 'x'))).toBe('E_FS_SYMLINK_ESCAPE');
    expect(code(await fs.list('link'))).toBe('E_FS_SYMLINK_ESCAPE');
    expect(await fs.exists('link/secret.txt')).toBe(false);
    expect(readdirSync(outside)).toEqual(['secret.txt']);
  });

  it('reports missing files and large files', async () => {
    const fs = createNodeFs(root, { maxReadBytes: 1 });
    expect(code(await createNodeFs(root).readText('missing.txt'))).toBe('E_FS_NOT_FOUND');
    writeFileSync(path.join(root, 'big.txt'), 'xx');
    expect(code(await fs.readText('big.txt'))).toBe('E_FS_TOO_LARGE');
  });

  it('applies the same rules with win32 path semantics', async () => {
    const calls: string[] = [];
    const fake = {
      realpath: (p: string) => Promise.resolve((calls.push(p), p)),
      readFile: () => Promise.resolve(Buffer.from('x')),
      stat: () => Promise.resolve({ size: 1 } as never),
      writeFile: () => Promise.resolve(),
      rename: () => Promise.resolve(),
      mkdir: () => Promise.resolve(undefined),
      rm: () => Promise.resolve(),
      readdir: () => Promise.resolve([] as never),
      lstat: () => Promise.resolve({} as never),
    };
    const fs = createNodeFs('C:\\proj', { fs: fake as never, path: path.win32 });
    expect(code(await fs.readText('..\\other\\a.txt'))).toBe('E_FS_OUTSIDE_ROOT');
    expect(code(await fs.readText('D:\\other\\a.txt'))).toBe('E_FS_OUTSIDE_ROOT');
    expect(code(await fs.readText('images/a.png'))).toBe('ok');
    expect(code(await fs.readText('C:\\proj\\a.md'))).toBe('ok');
  });
});
