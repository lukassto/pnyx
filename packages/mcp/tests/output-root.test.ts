import { existsSync } from 'node:fs';
import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { checkOutput } from '../src/tools/output-path';
import { connect, textOf } from './helpers/client';
import type { Connected } from './helpers/client';
import { realWorkspace } from './helpers/real-services';

let session: Connected | undefined;
afterEach(async () => {
  await session?.close();
  session = undefined;
});

const OUTSIDE = ['../out', '/tmp/pnyx-out', 'a/../../out', '..\\out', 'C:\\out'];

describe('build output outside the workspace root', () => {
  it.each(OUTSIDE)('refuses %s with E_FS_OUTSIDE_ROOT and a fix', (output) => {
    const result = checkOutput('talk', output);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error[0]).toMatchObject({ code: 'E_FS_OUTSIDE_ROOT', path: '' });
      expect(result.error[0]?.fix).toContain('parent folder');
    }
  });

  it('keeps folders that stay inside the root', () => {
    expect(checkOutput('talk', 'talk/../site/out')).toEqual({ ok: true, output: 'site/out' });
    expect(checkOutput('talk', undefined)).toEqual({ ok: true, output: 'talk/dist' });
  });

  it('fails the deck_build call and writes nothing, never reporting a build', async () => {
    const ws = await realWorkspace();
    session = await connect(ws.services, { hidePaths: [ws.root] });
    await session.client.callTool({ name: 'deck_new', arguments: { dir: 'talk' } });
    const before = await readdir(ws.root);
    for (const output of ['../out', '/tmp/pnyx-out']) {
      const result = await session.client.callTool({
        name: 'deck_build',
        arguments: { deck: 'talk', output, noLint: true },
      });
      expect(result.isError, output).toBe(true);
      expect(textOf(result)).toContain('E_FS_OUTSIDE_ROOT');
      expect(textOf(result)).not.toContain('Built');
    }
    expect(await readdir(ws.root)).toEqual(before);
    expect(existsSync(join(ws.root, 'out'))).toBe(false);
    expect(existsSync(join(ws.root, 'tmp'))).toBe(false);
  });
});
