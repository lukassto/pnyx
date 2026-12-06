// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_DEFAULTS } from '../config/defaults';
import type { WindowLauncherPort } from '../ports';

const TABLE = APP_DEFAULTS.present.browsers;

/** The browsers that pnyx knows how to start. The order of the config is the order of `auto`. */
export type BrowserId = keyof typeof TABLE;
/** How a browser is driven: `chromium` has an app mode, the others only open a normal window. */
export type BrowserKind = (typeof TABLE)[BrowserId]['kind'];

const BROWSER_IDS = Object.keys(TABLE) as BrowserId[];
/** The values of `--browser`. */
export const BROWSER_CHOICES = ['auto', ...BROWSER_IDS, 'default'] as const;
export type BrowserChoice = (typeof BROWSER_CHOICES)[number];

export interface InstalledBrowser {
  readonly id: BrowserId;
  readonly label: string;
  readonly kind: BrowserKind;
  /** The program to start. For Safari that is the `open` program, which opens it by name. */
  readonly file: string;
}

type Folder = 'mac' | 'win' | 'linux';
const folderOf = (platform: string): Folder =>
  platform === 'darwin' ? 'mac' : platform === 'win32' ? 'win' : 'linux';

/** Fills in `~` and `%NAME%`. A candidate that needs a value the system lacks is dropped. */
export function expandPath(path: string, launcher: WindowLauncherPort): string | undefined {
  let out = path;
  if (out.startsWith('~')) {
    const home = launcher.home();
    if (home === undefined) return undefined;
    out = home + out.slice(1);
  }
  for (const match of out.match(/%[^%]+%/g) ?? []) {
    const value = launcher.env(match.slice(1, -1));
    if (value === undefined || value === '') return undefined;
    out = out.replace(match, value);
  }
  return out;
}

const candidatesOf = (id: BrowserId, launcher: WindowLauncherPort): string[] =>
  TABLE[id][folderOf(launcher.platform)]
    .map((path) => expandPath(path, launcher))
    .filter((path): path is string => path !== undefined);

/** One known browser, when it is installed. Nothing is started to find out. */
export function findBrowser(
  id: BrowserId,
  launcher: WindowLauncherPort,
): InstalledBrowser | undefined {
  const found = launcher.find(candidatesOf(id, launcher));
  if (found === undefined) return undefined;
  const entry = TABLE[id];
  // Safari is an app bundle without a program to start: `open -a` starts it.
  const file = entry.kind === 'safari' ? APP_DEFAULTS.present.macOpen : found;
  return { id, label: entry.label, kind: entry.kind, file };
}

/** The installed known browsers, in the order of the config. */
export function installedBrowsers(launcher: WindowLauncherPort): InstalledBrowser[] {
  return BROWSER_IDS.flatMap((id) => findBrowser(id, launcher) ?? []);
}

/** A browser the person pointed to, in place of the one that pnyx would find. */
export function browserAt(id: BrowserId, file: string): InstalledBrowser {
  const entry = TABLE[id];
  return { id, label: entry.label, kind: entry.kind, file };
}
