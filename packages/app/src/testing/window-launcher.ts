// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import type { BrowserProcess, WindowLauncherPort } from '../ports';

export interface FakeLauncherOptions {
  readonly platform?: string;
  /** Programs that exist, by absolute path or bare name. */
  readonly installed?: readonly string[];
  readonly env?: Readonly<Record<string, string>>;
  readonly home?: string | undefined;
}

/** A browser launcher over a list of installed programs. It never starts anything. */
export function fakeLauncher(options: FakeLauncherOptions = {}) {
  const starts: { file: string; args: readonly string[]; outlive: boolean }[] = [];
  const profiles: string[] = [];
  const removed: string[] = [];
  const stopped: number[] = [];
  const exits: ((code: number | null) => void)[] = [];
  const installed = new Set(options.installed ?? []);
  const port: WindowLauncherPort = {
    platform: options.platform ?? 'linux',
    env: (name) => options.env?.[name],
    home: () => ('home' in options ? options.home : '/home/test'),
    find: (candidates) => candidates.find((c) => installed.has(c)),
    createProfile: (prefix) => {
      const dir = `/tmp/${prefix}${String(profiles.length)}`;
      profiles.push(dir);
      return Promise.resolve(ok(dir));
    },
    removeProfile: (dir) => {
      removed.push(dir);
      return Promise.resolve();
    },
    start: (file, args, { outlive }) => {
      starts.push({ file, args, outlive });
      const exited = new Promise<number | null>((resolve) => exits.push(resolve));
      const process: BrowserProcess = {
        exited,
        stop: (graceMs) => {
          stopped.push(graceMs);
          exits.at(-1)?.(null);
          return exited.then(() => undefined);
        },
      };
      return Promise.resolve(ok(process));
    },
  };
  /** Ends the last started browser, as if the person closed its window. */
  const closeWindow = (code: number | null = 0): void => {
    exits.at(-1)?.(code);
  };
  return { port, starts, profiles, removed, stopped, closeWindow };
}
