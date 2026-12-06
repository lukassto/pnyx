// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { BrowserKind } from './browsers';

/** What decides the argument list of a browser. */
export interface WindowSpec {
  readonly kind: BrowserKind;
  /** The deck URL. The caller has checked that it is local. */
  readonly url: string;
  readonly fullscreen: boolean;
  readonly size: { readonly width: number; readonly height: number };
  readonly position?: { readonly x: number; readonly y: number } | undefined;
  /** A throw-away profile folder, which makes the browser start a process of its own. */
  readonly profileDir?: string | undefined;
  /** The name that macOS `open -a` takes for Safari. */
  readonly appName: string;
}

/**
 * The argument list for one browser, never a shell line. `--app` is what removes tabs and the
 * address bar. A profile folder of our own keeps the window flags from being handed to a running
 * browser, which would ignore them.
 */
export function windowArgv(spec: WindowSpec): string[] {
  const { url, profileDir } = spec;
  if (spec.kind === 'safari') return ['-a', spec.appName, url];
  if (spec.kind === 'firefox')
    return [
      ...(profileDir === undefined ? [] : ['-no-remote', '-profile', profileDir]),
      ...(spec.fullscreen ? ['-kiosk'] : ['-new-window']),
      url,
    ];
  return [
    `--app=${url}`,
    ...(profileDir === undefined
      ? []
      : [
          `--user-data-dir=${profileDir}`,
          '--no-first-run',
          '--no-default-browser-check',
          // A translate bubble over the first slide is not wanted in front of an audience.
          '--disable-features=Translate',
        ]),
    ...(spec.fullscreen
      ? ['--start-fullscreen']
      : [`--window-size=${spec.size.width},${spec.size.height}`]),
    ...(spec.position === undefined
      ? []
      : [`--window-position=${spec.position.x},${spec.position.y}`]),
  ];
}
