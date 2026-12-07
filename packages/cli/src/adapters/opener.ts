// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { spawn } from 'node:child_process';
import { fail, ok } from '@pnyx/core';
import { CLI_DEFAULTS } from '../config/defaults';
import { APP_DEFAULTS, problem } from '@pnyx/app';
import type { OpenerPort } from '@pnyx/app';

interface Child {
  on(event: 'error', listener: (error: Error) => void): unknown;
  unref(): void;
}

type Spawn = (
  file: string,
  args: readonly string[],
  options: { detached: true; stdio: 'ignore'; windowsHide: true },
) => Child;

/** The command that opens a URL on a platform. The URL is a single argument, never part of a shell line. */
export function openerCommand(platform: string, url: string): { file: string; args: string[] } {
  if (platform === 'darwin') return { file: 'open', args: [url] };
  // `start` is a cmd.exe built-in. The empty string is the window title that `start` expects first.
  if (platform === 'win32') return { file: 'cmd', args: ['/c', 'start', '""', url] };
  return { file: 'xdg-open', args: [url] };
}

const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Only the hosts that the dev server answers to count as local. */
const LOCAL = new RegExp(
  `^https?://(${APP_DEFAULTS.server.allowedHostNames.map(escapeRegExp).join('|')})(:\\d+)?(/|$)`,
);

/** Opens a local URL with the OS opener. Anything that is not a local http URL is refused. */
export function createOpener(platform: string, run: Spawn = spawn): OpenerPort {
  return {
    open: (url) =>
      new Promise((resolve) => {
        const refuse = (detail: string): void => {
          resolve(fail([problem('E_CLI_OPEN_FAILED', { detail, url })]));
        };
        // cmd.exe expands `%` and, with delayed expansion, `!` even in the fragment that `start` receives.
        const unsafe =
          platform === 'win32'
            ? /[&|<>^"\s%!]/.test(url)
            : /[&|<>^"\s]/.test(url.replace(/#.*$/, ''));
        if (!LOCAL.test(url) || unsafe) {
          refuse('not a local URL');
          return;
        }
        const { file, args } = openerCommand(platform, url);
        try {
          const child = run(file, args, { detached: true, stdio: 'ignore', windowsHide: true });
          child.on('error', (error) => {
            refuse(error.message);
          });
          child.unref();
          // A missing opener reports itself as an error event shortly after the start.
          setTimeout(() => {
            resolve(ok(undefined));
          }, CLI_DEFAULTS.open.graceMs);
        } catch (error) {
          refuse(String(error));
        }
      }),
  };
}
