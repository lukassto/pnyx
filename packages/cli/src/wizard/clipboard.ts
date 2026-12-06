// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CLI_DEFAULTS } from '../config/defaults';

/** Puts text on the system clipboard. `false` means there was no tool or it failed, never an error. */
export interface Clipboard {
  copy(text: string): Promise<boolean>;
}

export interface ClipboardDeps {
  readonly platform: string;
  /** The PATH variable. */
  readonly path: string | undefined;
  /** PATHEXT on Windows, else undefined. */
  readonly pathExt: string | undefined;
  /** Whether a file exists and may be executed. Nothing is run to find out. */
  isExecutable(file: string): boolean;
  /** Runs the tool with `input` on stdin, resolves true on exit code 0. Never through a shell. */
  run(argv: readonly string[], input: string): Promise<boolean>;
}

const WIN_DEFAULT_EXT = '.COM;.EXE;.BAT;.CMD';

/** The full path of `bin` on PATH, or undefined. Looks at files only. */
function locate(bin: string, d: ClipboardDeps): string | undefined {
  const win = d.platform === 'win32';
  const slash = win ? '\\' : '/';
  const dirs = (d.path ?? '').split(win ? ';' : ':').filter((x) => x !== '');
  const exts = win ? (d.pathExt ?? WIN_DEFAULT_EXT).split(';').filter((e) => e !== '') : [''];
  for (const dir of dirs)
    for (const ext of exts) {
      const file = `${dir.replace(/[\\/]$/, '')}${slash}${bin}${ext}`;
      if (d.isExecutable(file)) return file;
    }
  return undefined;
}

type Tools = Readonly<Record<string, readonly { bin: string; args: readonly string[] }[]>>;

/** The clipboard of this machine: the first known tool on PATH, or a port that copies nothing. */
export function createClipboard(d: ClipboardDeps): Clipboard {
  const tools = (CLI_DEFAULTS.wizard.clipboard as Tools)[d.platform] ?? [];
  return {
    async copy(text) {
      for (const tool of tools) {
        const file = locate(tool.bin, d);
        if (file !== undefined) return d.run([file, ...tool.args], text);
      }
      return false;
    },
  };
}
