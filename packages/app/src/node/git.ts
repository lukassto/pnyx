// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { execFile } from 'node:child_process';
import { fail, ok } from '@pnyx/core';
import { APP_DEFAULTS } from '../config/defaults';
import { problem } from '../errors';
import type { GitPort } from '../ports';

/** A ref is a name, never an option: it starts with a letter, digit or `@`. */
const REF = /^[A-Za-z0-9@][A-Za-z0-9._/~^@{}-]*$/;

type Exec = (
  file: string,
  args: readonly string[],
  options: { cwd: string; timeout: number; maxBuffer: number; windowsHide: boolean },
  done: (error: Error | null, stdout: string) => void,
) => void;

/** Reads a file of a git revision with `git show`. No shell is involved and the ref is checked first. */
export function createGit(root: string, exec: Exec = execFile): GitPort {
  return {
    show(ref, path) {
      const what = `${ref}:${path}`;
      const parts = path.split('/');
      if (!REF.test(ref) || path.startsWith('/') || parts.includes('..'))
        return Promise.resolve(
          fail([problem('E_CLI_DIFF_READ', { what, detail: 'not a valid git ref or path' })]),
        );
      return new Promise((resolve) => {
        exec(
          'git',
          ['show', `${ref}:./${path}`],
          {
            cwd: root,
            timeout: APP_DEFAULTS.diff.gitTimeoutMs,
            maxBuffer: APP_DEFAULTS.diff.maxGitBytes,
            windowsHide: true,
          },
          (error, stdout) => {
            if (error === null) {
              resolve(ok(stdout));
              return;
            }
            const missing = (error as NodeJS.ErrnoException).code === 'ENOENT';
            resolve(
              fail([
                problem(missing ? 'E_CLI_DIFF_NO_GIT' : 'E_CLI_DIFF_READ', {
                  what,
                  detail: error.message.split('\n')[0] ?? '',
                }),
              ]),
            );
          },
        );
      });
    },
  };
}
