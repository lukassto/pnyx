// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { watch } from 'node:fs';
import type { FSWatcher } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { CLI_DEFAULTS } from '../config/defaults';
import type { NetworkPort, WatchPort } from '@pnyx/app';

/** Paths below an ignored folder and temporary files from atomic writes never trigger a rebuild. */
export const isIgnored = (name: string, skip: ReadonlySet<string>): boolean =>
  name.split(/[\\/]/).some((part) => skip.has(part) || part.endsWith('.tmp'));

/**
 * File watching with `fs.watch` in recursive mode, which Node 22 supports on macOS, Windows and
 * Linux. One timer per burst of events keeps editors that save in several steps to one rebuild.
 */
export function createWatcher(debounceMs: number = CLI_DEFAULTS.watch.debounceMs): WatchPort {
  return {
    watch(root, ignore, onChange) {
      let timer: NodeJS.Timeout | undefined;
      const skip = new Set([...ignore, ...CLI_DEFAULTS.watch.ignore]);
      const watcher: FSWatcher = watch(root, { recursive: true }, (_event, name) => {
        if (isIgnored(name ?? '', skip)) return;
        clearTimeout(timer);
        timer = setTimeout(onChange, debounceMs);
      });
      return () => {
        clearTimeout(timer);
        watcher.close();
      };
    },
  };
}

export const createNetwork = (): NetworkPort => ({
  lanAddresses: () =>
    Object.values(networkInterfaces())
      .flat()
      .flatMap((info) => (info?.family === 'IPv4' && !info.internal ? [info.address] : [])),
});
