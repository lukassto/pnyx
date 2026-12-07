// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { commandLine } from '../wizard/prompt';

/** Where programs are looked up and how the machine names its executables. */
export interface ProgramEnv {
  readonly platform: string;
  readonly path: string | undefined;
  readonly pathExt: string | undefined;
}

/**
 * How to start one program. A Windows batch shim (`.cmd`, `.bat`) is never started: Node refuses it
 * without a shell and pnyx never builds a shell command line, so the plan carries the line for the
 * person to run in their own terminal.
 */
export type SpawnPlan =
  | { readonly ok: true; readonly file: string; readonly args: readonly string[] }
  | { readonly ok: false; readonly shim: true; readonly reason: string };

const WIN_EXT = '.COM;.EXE;.BAT;.CMD';
const SEPARATOR = /[\\/]/;
/** Looks `bin` up like Windows does: every folder of PATH in order, in each folder every PATHEXT extension in order. POSIX has one candidate per folder and no extension. */
export function resolveProgram(
  bin: string,
  env: ProgramEnv,
  exists: (file: string) => boolean,
): string | undefined {
  const win = env.platform === 'win32';
  const exts = win ? (env.pathExt ?? WIN_EXT).split(';').filter((e) => e !== '') : [''];
  const slash = win ? '\\' : '/';
  // A name with a folder in it is taken as it is, not searched on PATH.
  const dirs = SEPARATOR.test(bin)
    ? ['']
    : (env.path ?? '').split(win ? ';' : ':').filter((d) => d !== '');
  const named = win && /\.[^\\/.]+$/.test(bin) ? [''] : [];
  for (const dir of dirs) {
    const base = dir === '' ? bin : `${dir.replace(/[\\/]$/, '')}${slash}${bin}`;
    for (const ext of [...named, ...exts]) if (exists(`${base}${ext}`)) return `${base}${ext}`;
  }
  return undefined;
}

/**
 * How to start `argv`. The program and arguments always go to the system as an argument array,
 * never through a shell. On Windows the program is resolved with PATHEXT first, so `claude` finds
 * `claude.exe`. A `.cmd` or `.bat` file is refused with a plain line that names the command.
 */
export function planSpawn(
  argv: readonly string[],
  env: ProgramEnv,
  exists: (file: string) => boolean,
): SpawnPlan {
  const [command = '', ...args] = argv;
  if (env.platform !== 'win32') return { ok: true, file: command, args };
  const file = resolveProgram(command, env, exists) ?? command;
  const ext = /\.([^\\/.]+)$/.exec(file)?.[1]?.toLowerCase();
  if (ext === 'cmd' || ext === 'bat')
    return {
      ok: false,
      shim: true,
      reason: `${command} is a Windows batch shim (.${ext}) and pnyx does not start it. Run this in your own terminal: ${commandLine(argv, 'win32')}`,
    };
  return { ok: true, file, args };
}
