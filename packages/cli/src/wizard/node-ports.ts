// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { spawn, spawnSync } from 'node:child_process';
import {
  accessSync,
  constants,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { emitKeypressEvents } from 'node:readline';
import { wiz } from '../messages/wizard';
import { CLI_DEFAULTS } from '../config/defaults';
import { planSpawn } from '../adapters/program';
import type { ProgramEnv } from '../adapters/program';
import { createClipboard } from './clipboard';
import { editorWords, fallbackEditor } from './editor';
import type { Clipboard } from './clipboard';
import { createLauncher } from './launcher';
import type { Launcher } from './launcher';
import type { WizardIo } from './run-wizard';
import { SCREEN } from './screen';
import type { DirState, Key } from './types';

/** The real terminal, file system and process behind the wizard. Wired in `bin.ts` only. */
export interface WizardPorts {
  readonly io: WizardIo;
  readonly launcher: Launcher;
  readonly clipboard: Clipboard;
  /** State of a folder, relative to `cwd` (an absolute path). */
  dirState(cwd: string, dir: string): DirState;
  readonly platform: string;
}

interface Proc {
  readonly stdin: NodeJS.ReadStream;
  readonly stdout: NodeJS.WriteStream;
  readonly env: NodeJS.ProcessEnv;
  readonly platform: string;
  on(event: 'exit', cb: () => void): unknown;
}

const programEnv = (proc: Proc): ProgramEnv => ({
  platform: proc.platform,
  path: proc.env.PATH,
  pathExt: proc.env.PATHEXT,
});

const isExecutable = (file: string): boolean => {
  try {
    accessSync(file, constants.X_OK);
    return statSync(file).isFile();
  } catch {
    return false;
  }
};

function dirState(cwd: string, dir: string): DirState {
  try {
    const p = resolve(cwd, dir);
    return statSync(p).isDirectory() ? (readdirSync(p).length > 0 ? 'nonempty' : 'empty') : 'file';
  } catch {
    return 'missing';
  }
}

const rawUsed = { value: false };

function keysOf(proc: Proc): WizardIo['readKeys'] {
  return (onKey, onPasteEnd) => {
    const input = proc.stdin;
    emitKeypressEvents(input);
    input.setRawMode(true);
    rawUsed.value = true;
    input.resume();
    let pasting = false;
    const handler = (
      str: string | undefined,
      key: { name?: string; ctrl?: boolean; shift?: boolean; meta?: boolean } | undefined,
    ): void => {
      const k = key ?? {};
      if (k.name === 'paste-start') {
        pasting = true;
        return;
      }
      if (k.name === 'paste-end') {
        pasting = false;
        onPasteEnd();
        return;
      }
      const ch =
        str !== undefined && str.length >= 1 && k.ctrl !== true && k.meta !== true && str >= ' '
          ? str
          : '';
      const out: Key = { name: k.name, ch, ctrl: k.ctrl, shift: k.shift, meta: k.meta };
      onKey(out, pasting);
    };
    input.on('keypress', handler);
    return () => {
      input.off('keypress', handler);
      input.setRawMode(false);
      input.pause();
    };
  };
}

/** Runs a clipboard tool with the text on stdin. Output is dropped, so a tool that stays in the background cannot hold the terminal. */
function pipeInto(argv: readonly string[], input: string): Promise<boolean> {
  return new Promise((resolve) => {
    const [command, ...args] = argv;
    if (command === undefined) {
      resolve(false);
      return;
    }
    const child = spawn(command, args, { stdio: ['pipe', 'ignore', 'ignore'], shell: false });
    child.on('error', () => {
      resolve(false);
    });
    child.on('exit', (code) => {
      resolve(code === 0);
    });
    child.stdin.on('error', () => undefined);
    child.stdin.end(input);
  });
}

/** Opens the text in the editor of the person and returns what they saved. */
function edit(proc: Proc, text: string): string {
  const dir = mkdtempSync(join(tmpdir(), CLI_DEFAULTS.wizard.editorFile));
  const file = join(dir, `${CLI_DEFAULTS.wizard.editorFile}.txt`);
  try {
    writeFileSync(file, text);
    proc.stdin.setRawMode(false);
    const env = programEnv(proc);
    const own = editorWords(proc.env.VISUAL ?? proc.env.EDITOR ?? '', proc.platform);
    // The editor may carry arguments, such as "code --wait". It is the person's own setting.
    // A Windows batch shim such as code.cmd is never started: the plain editor opens instead.
    const chosen = planSpawn(
      [...(own.length > 0 ? own : [fallbackEditor(proc.platform)]), file],
      env,
      isExecutable,
    );
    const start = chosen.ok
      ? chosen
      : planSpawn([fallbackEditor(proc.platform), file], env, isExecutable);
    if (!chosen.ok) proc.stdout.write(`${wiz('editorShim', { editor: own[0] ?? '' })}\n`);
    if (start.ok) spawnSync(start.file, start.args, { stdio: 'inherit' });
    proc.stdin.setRawMode(true);
    return readFileSync(file, 'utf8');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export function createWizardPorts(proc: Proc): WizardPorts {
  // Only a terminal that was switched to raw input needs its modes put back; a pipe must stay clean.
  proc.on('exit', () => {
    if (proc.stdout.isTTY && proc.stdin.isTTY && rawUsed.value)
      proc.stdout.write(SCREEN.pasteOff + SCREEN.showCursor);
  });
  return {
    platform: proc.platform,
    io: {
      write: (t) => void proc.stdout.write(t),
      size: () => ({ columns: proc.stdout.columns, rows: proc.stdout.rows }),
      readKeys: keysOf(proc),
      onResize: (fn) => {
        proc.stdout.on('resize', fn);
        return () => void proc.stdout.off('resize', fn);
      },
      editExternally: (text) => edit(proc, text),
      sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
    },
    launcher: createLauncher(
      (cmd, args, options) => spawn(cmd, [...args], options),
      (argv) => planSpawn(argv, programEnv(proc), isExecutable),
    ),
    clipboard: createClipboard({
      platform: proc.platform,
      path: proc.env.PATH,
      pathExt: proc.env.PATHEXT,
      isExecutable,
      run: pipeInto,
    }),
    dirState,
  };
}
