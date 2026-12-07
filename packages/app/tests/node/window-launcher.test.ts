import { mkdtemp, rm, stat, writeFile, chmod } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import { afterEach, describe, expect, it } from 'vitest';
import { createWindowLauncher } from '../../src/node/window-launcher';

const made: string[] = [];
afterEach(async () => {
  for (const dir of made.splice(0))
    await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});
const launcher = (env: NodeJS.ProcessEnv = process.env) =>
  createWindowLauncher({ platform: process.platform, env });

describe('window launcher', () => {
  // Needs the execute bit and a colon-separated PATH, neither of which Windows has.
  it.skipIf(process.platform === 'win32')(
    'finds a program by absolute path or on PATH, and skips what is not a program',
    async () => {
      const dir = await mkdtemp(join(tmpdir(), 'pnyx-test-'));
      made.push(dir);
      const tool = join(dir, 'fake-browser');
      await writeFile(tool, '#!/bin/sh\n');
      await chmod(tool, 0o755);
      const plain = join(dir, 'plain');
      await writeFile(plain, 'x');
      await chmod(plain, 0o644);
      const l = launcher({ PATH: `relative:${dir}` });
      expect(l.find([join(dir, 'missing'), tool])).toBe(tool);
      expect(l.find(['fake-browser'])).toBe(tool);
      expect(l.find(['plain', dir, 'a/b'])).toBeUndefined();
      expect(l.find([])).toBeUndefined();
    },
  );

  it('makes a profile folder that only the owner can use, and removes it', async () => {
    const l = launcher();
    const made1 = await l.createProfile('pnyx-test-profile-');
    expect(made1.ok).toBe(true);
    if (!made1.ok) return;
    const info = await stat(made1.value);
    if (process.platform !== 'win32') expect(info.mode & 0o777).toBe(0o700);
    await writeFile(join(made1.value, 'file'), 'x');
    await l.removeProfile(made1.value);
    await expect(stat(made1.value)).rejects.toThrow();
    await l.removeProfile(made1.value);
  });

  it('starts a program without a shell and reports its exit code', async () => {
    const l = launcher();
    const started = await l.start(process.execPath, ['-e', 'process.exit(7)'], { outlive: false });
    expect(started.ok && (await started.value.exited)).toBe(7);
  });

  it('does not interpret shell characters in an argument', async () => {
    const l = launcher();
    const script = 'process.exit(process.argv[1] === "a; echo b && $(x)" ? 0 : 9)';
    const started = await l.start(process.execPath, ['-e', script, 'a; echo b && $(x)'], {
      outlive: false,
    });
    expect(started.ok && (await started.value.exited)).toBe(0);
  });

  it('reports a program that cannot start', async () => {
    const started = await launcher().start('/nonexistent/pnyx-browser', [], { outlive: true });
    expect(!started.ok && started.error[0]?.code).toBe('E_CLI_OPEN_FAILED');
  });

  it.skipIf(process.platform === 'win32')(
    'stops a running program, and kills one that ignores SIGTERM',
    async () => {
      const l = launcher();
      const polite = await l.start(process.execPath, ['-e', 'setInterval(()=>{},1000)'], {
        outlive: false,
      });
      if (!polite.ok) throw new Error('did not start');
      await polite.value.stop(2000);
      expect(await polite.value.exited).toBeNull();
      await polite.value.stop(10);
      const stubborn = await l.start(
        process.execPath,
        ['-e', 'process.on("SIGTERM",()=>{});setInterval(()=>{},1000)'],
        { outlive: false },
      );
      if (!stubborn.ok) throw new Error('did not start');
      // The handler needs a moment to be installed, so wait for the first output of a second program is
      // not possible with ignored stdio. A short grace period is enough: the kill follows it.
      await new Promise((r) => setTimeout(r, 300));
      await stubborn.value.stop(100);
      expect(await stubborn.value.exited).toBeNull();
    },
  );
});
