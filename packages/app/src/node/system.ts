// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { kill } from 'node:process';
import { APP_DEFAULTS } from '../config/defaults';
import { agentSessionOf } from '../services/agent-session';
import { defaultImporter } from './module-loader';
import type { Importer } from './module-loader';
import type { ClockPort, FsPort, LogPort, SystemPort } from '../ports';

const on = (v: string | undefined): boolean => v !== undefined && v !== '' && v !== '0';

export const systemClock: ClockPort = { now: () => Date.now() };

export function createSystem(
  env: NodeJS.ProcessEnv,
  proc: {
    version: string;
    platform: string;
    pid?: number;
    argv?: readonly string[];
    stdin?: { isTTY?: boolean; setEncoding?: (encoding: BufferEncoding) => unknown };
    stdout?: { isTTY?: boolean; columns?: number; rows?: number };
    stderr?: { isTTY?: boolean };
  },
  importer: Importer = defaultImporter,
): SystemPort {
  return {
    nodeVersion: () => proc.version,
    platform: () => proc.platform,
    env: (name) => env[name],
    hasModule: (name) =>
      importer(name).then(
        () => true,
        () => false,
      ),
    pid: () => proc.pid ?? 0,
    alive: (pid) => {
      try {
        kill(pid, 0);
        return true;
      } catch (error) {
        return (error as NodeJS.ErrnoException).code === 'EPERM';
      }
    },
    scriptPath: () => proc.argv?.[1] ?? '',
    home: () => homedir() || undefined,
    interactive: () =>
      proc.stdin?.isTTY === true &&
      proc.stderr?.isTTY === true &&
      !on(env.CI) &&
      agentSessionOf((n) => env[n]) === undefined,
    terminal: () => ({
      stdinTTY: proc.stdin?.isTTY === true,
      stdoutTTY: proc.stdout?.isTTY === true,
      stderrTTY: proc.stderr?.isTTY === true,
      columns: proc.stdout?.columns ?? APP_DEFAULTS.terminalSize.columns,
      rows: proc.stdout?.rows ?? APP_DEFAULTS.terminalSize.rows,
    }),
    readStdin: async () => {
      if (
        proc.stdin === undefined ||
        proc.stdin.isTTY === true ||
        proc.stdin.setEncoding === undefined
      )
        return '';
      proc.stdin.setEncoding('utf8');
      let text = '';
      for await (const chunk of proc.stdin as AsyncIterable<string>) text += chunk;
      return text;
    },
    writeNew: (path, text) =>
      writeFile(path, text, { flag: 'wx' }).then(
        () => undefined,
        (error: unknown) =>
          (error as NodeJS.ErrnoException).code === 'EEXIST'
            ? 'the file already exists'
            : (error as Error).message,
      ),
    async writable(fs: FsPort) {
      const probe = '.pnyx-write-check';
      const written = await fs.writeText(probe, '');
      if (written.ok) await fs.remove(probe);
      return written.ok;
    },
  };
}

/** One line per step on stderr. Colour only when the stream is a terminal and NO_COLOR is unset. */
export function createLog(
  write: (text: string) => void,
  options: { color: boolean; quiet: boolean },
): LogPort {
  const paint = (code: number, text: string) =>
    options.color ? `\u001b[${code}m${text}\u001b[0m` : text;
  return {
    step: (text) => {
      if (!options.quiet) write(`${paint(2, APP_DEFAULTS.bin)} ${text}\n`);
    },
    warn: (text) => {
      write(`${paint(33, 'warning')} ${text}\n`);
    },
  };
}
