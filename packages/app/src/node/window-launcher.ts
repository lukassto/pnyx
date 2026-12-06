// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { spawn } from 'node:child_process';
import { accessSync, constants, statSync } from 'node:fs';
import { chmod, mkdtemp, rm } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { delimiter, isAbsolute, join } from 'node:path';
import { fail, ok } from '@pnyx/core';
import { problem } from '../errors';
import type { BrowserProcess, WindowLauncherPort } from '../ports';

export interface WindowLauncherOptions {
  readonly platform: string;
  readonly env: NodeJS.ProcessEnv;
}

/** Owner only: a profile folder holds the deck URL and its token in the browser's history. */
const PRIVATE_MODE = 0o700;
const REMOVE_TRIES = 5;

const isProgram = (path: string, platform: string): boolean => {
  try {
    if (!statSync(path).isFile()) return false;
    // Windows has no execute bit, the file extension decides there.
    if (platform !== 'win32') accessSync(path, constants.X_OK);
    return true;
  } catch {
    return false;
  }
};

function lookUp(candidate: string, options: WindowLauncherOptions): string | undefined {
  if (isAbsolute(candidate)) return isProgram(candidate, options.platform) ? candidate : undefined;
  // A bare name is a Linux command. It is looked up on PATH here, so no `which` is started.
  if (candidate.includes('/') || candidate.includes('\\')) return undefined;
  for (const folder of (options.env.PATH ?? '').split(delimiter)) {
    const file = join(folder, candidate);
    if (folder !== '' && isAbsolute(folder) && isProgram(file, options.platform)) return file;
  }
  return undefined;
}

function wrap(child: ReturnType<typeof spawn>): BrowserProcess {
  const exited = new Promise<number | null>((resolve) => {
    child.once('exit', (code) => {
      resolve(code);
    });
    child.once('error', () => {
      resolve(null);
    });
  });
  return {
    exited,
    async stop(graceMs) {
      if (child.exitCode !== null || child.signalCode !== null) return;
      child.kill('SIGTERM');
      let timer: NodeJS.Timeout | undefined;
      const late = new Promise<'late'>((resolve) => {
        timer = setTimeout(() => {
          resolve('late');
        }, graceMs);
      });
      const result = await Promise.race([exited.then(() => 'gone' as const), late]);
      clearTimeout(timer);
      if (result === 'late') {
        child.kill('SIGKILL');
        await exited;
      }
    },
  };
}

/**
 * The real browser launcher: known install paths, a private profile folder under the temp folder
 * and `spawn` with an argument list. No shell, no remote debugging port, loopback URLs only.
 */
export function createWindowLauncher(options: WindowLauncherOptions): WindowLauncherPort {
  return {
    platform: options.platform,
    env: (name) => options.env[name],
    home: () => homedir() || undefined,
    find(candidates) {
      for (const candidate of candidates) {
        const found = lookUp(candidate, options);
        if (found !== undefined) return found;
      }
      return undefined;
    },
    async createProfile(prefix) {
      try {
        const dir = await mkdtemp(join(tmpdir(), prefix));
        await chmod(dir, PRIVATE_MODE);
        return ok(dir);
      } catch (error) {
        return fail([problem('E_FS_IO', { path: tmpdir(), detail: String(error) })]);
      }
    },
    async removeProfile(dir) {
      // The browser may still be writing for a moment after it ended, hence the retries.
      await rm(dir, { recursive: true, force: true, maxRetries: REMOVE_TRIES }).catch(
        () => undefined,
      );
    },
    start: (file, args, { outlive }) =>
      new Promise((resolve) => {
        const child = spawn(file, [...args], {
          stdio: 'ignore',
          shell: false,
          detached: outlive,
          windowsHide: false,
        });
        child.once('error', (error) => {
          resolve(fail([problem('E_CLI_OPEN_FAILED', { detail: error.message, url: '' })]));
        });
        child.once('spawn', () => {
          if (outlive) child.unref();
          resolve(ok(wrap(child)));
        });
      }),
  };
}
