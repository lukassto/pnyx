// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Where programs are looked up and how the machine names its executables. */
export interface ProgramEnv {
  readonly platform: string;
  readonly path: string | undefined;
  readonly pathExt: string | undefined;
  /** The command interpreter of Windows (`ComSpec`). Defaults to `cmd.exe`. */
  readonly comSpec?: string | undefined;
}

/** How to start one program: `verbatim` hands the arguments to Windows exactly as built. */
export type SpawnPlan =
  | {
      readonly ok: true;
      readonly file: string;
      readonly args: readonly string[];
      readonly verbatim: boolean;
    }
  | { readonly ok: false; readonly reason: string };

const WIN_EXT = '.COM;.EXE;.BAT;.CMD';
const SEPARATOR = /[\\/]/;
/**
 * What cmd.exe may still act on inside a quoted word: `%` expands variables, `^` and `!` can under
 * delayed expansion, `"` ends the word. Control characters end the command line. A word with one
 * of them is refused, never escaped.
 */
// eslint-disable-next-line no-control-regex -- the control range is the point of the pattern
const UNSAFE_FOR_CMD = /["%^!\u0000-\u001f]/;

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

/** `"word"` for cmd.exe, or undefined when the word needs more than quotes. */
export function quoteForCmd(word: string): string | undefined {
  // A backslash before the closing quote would escape it for the program that parses the line next.
  if (UNSAFE_FOR_CMD.test(word) || word.endsWith('\\')) return undefined;
  return `"${word}"`;
}

/**
 * How to start `argv`. On POSIX the program and arguments pass through unchanged. On Windows the
 * program is resolved with PATHEXT: `.exe` and `.com` start directly, `.cmd` and `.bat` start
 * through `cmd.exe /d /s /c` because Node refuses them without a shell (CVE-2024-27980). Every word
 * is quoted, and a word that cmd.exe could still interpret makes the plan fail, so no argument is
 * ever escaped or reinterpreted.
 */
export function planSpawn(
  argv: readonly string[],
  env: ProgramEnv,
  exists: (file: string) => boolean,
): SpawnPlan {
  const [command = '', ...args] = argv;
  if (env.platform !== 'win32') return { ok: true, file: command, args, verbatim: false };
  const file = resolveProgram(command, env, exists) ?? command;
  const ext = /\.([^\\/.]+)$/.exec(file)?.[1]?.toLowerCase();
  if (ext === 'cmd' || ext === 'bat') {
    const words = [file, ...args].map(quoteForCmd);
    if (words.some((w) => w === undefined))
      return {
        ok: false,
        reason: `${command} is a ${ext} script and an argument is not safe to pass through cmd.exe`,
      };
    // With /s the outer quotes are removed and the rest runs as written.
    return {
      ok: true,
      file: env.comSpec ?? 'cmd.exe',
      args: ['/d', '/s', '/c', `"${words.join(' ')}"`],
      verbatim: true,
    };
  }
  return { ok: true, file, args, verbatim: false };
}
