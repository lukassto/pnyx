// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_DEFAULTS } from './defaults';

export interface UserDirsInput {
  readonly env: (name: string) => string | undefined;
  readonly platform: string;
  /** The home folder, or undefined when there is none. */
  readonly home: string | undefined;
}

export interface UserDirs {
  /** Per-user settings: XDG_CONFIG_HOME/pnyx, %APPDATA%\pnyx, else ~/.config/pnyx. */
  readonly config: string | undefined;
  /** Per-user state such as the first-run memory: XDG_STATE_HOME/pnyx, %LOCALAPPDATA%\pnyx, else ~/.local/state/pnyx. */
  readonly state: string | undefined;
  /** Templates shared across projects, below `config`. */
  readonly templates: string | undefined;
  /** Presenter layouts of every project, below `config`. */
  readonly presenterLayouts: string | undefined;
}

const D = APP_DEFAULTS.userDirs;

/** Where per-user files live. Pure: the separator follows the platform given, not the running one. */
export function userDirs(input: UserDirsInput): UserDirs {
  const win = input.platform === 'win32';
  const sep = win ? '\\' : '/';
  const join = (...parts: string[]): string => parts.join(sep);
  // XDG says a relative XDG_*_HOME is invalid and must be ignored, so only absolute values count.
  const absolute = (v: string | undefined): v is string =>
    v !== undefined && (win ? /^[A-Za-z]:[\\/]|^\\\\/.test(v) : v.startsWith('/'));
  const dir = (xdg: string, winVar: string, below: readonly string[]): string | undefined => {
    const base = input.env(win ? winVar : xdg);
    if (absolute(base)) return join(base, D.app);
    return input.home === undefined || input.home === ''
      ? undefined
      : join(input.home, ...below, D.app);
  };
  const config = dir('XDG_CONFIG_HOME', 'APPDATA', D.config);
  return {
    config,
    state: dir('XDG_STATE_HOME', 'LOCALAPPDATA', D.state),
    templates: config === undefined ? undefined : join(config, D.templates),
    presenterLayouts:
      config === undefined ? undefined : join(config, APP_DEFAULTS.files.presenterLayoutsDir),
  };
}
