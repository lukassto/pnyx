import * as path from 'node:path';
import type { TerminalInfo } from '@pnyx/app';
import type { CliDeps, Host } from '../../src/cli/host';
import { run } from '../../src/main';
import { makeDeps } from '@pnyx/app/testing';

export interface Ran {
  code: number;
  out: string;
  err: string;
  deps: CliDeps;
  files: Map<string, Uint8Array>;
  /** Raw bytes written to stdout, such as a PDF from `-o -`. */
  bytes: Uint8Array[];
}

/** Runs the CLI in memory: fake folder, fake ports, captured streams. */
export async function runCli(
  argv: string[],
  options: {
    files?: Record<string, string | Uint8Array>;
    env?: Record<string, string>;
    config?: string;
    deps?: Partial<CliDeps>;
    cwdExists?: boolean;
    /** A fake terminal: the run then draws as it would for a person. */
    tty?: Partial<TerminalInfo>;
  } = {},
): Promise<Ran> {
  const made = makeDeps<CliDeps>(options.files, options.deps);
  let out = '';
  let err = '';
  const bytes: Uint8Array[] = [];
  const host: Host = {
    cwd: '/project',
    version: '9.9.9',
    pathApi: path.posix,
    color: false,
    signal: new AbortController().signal,
    env: (n) => options.env?.[n],
    stdout: (t) => void (out += t),
    stderr: (t) => void (err += t),
    stdoutBytes: (b) => void bytes.push(b),
    now: () => 0,
    tty:
      options.tty === undefined
        ? undefined
        : {
            terminal: () => ({
              stdinTTY: true,
              stdoutTTY: true,
              stderrTTY: true,
              columns: 80,
              rows: 24,
              ...options.tty,
            }),
            platform: 'linux',
            every: () => () => undefined,
            sleep: () => Promise.resolve(),
            quit: () => undefined,
          },
    isDirectory: () => Promise.resolve(options.cwdExists ?? true),
    findConfig: (start) =>
      Promise.resolve(
        options.config === undefined
          ? undefined
          : { dir: start, file: `${start}/pnyx.config.yaml`, text: options.config },
      ),
    createDeps: () => made.deps,
  };
  const code = await run(argv, host);
  return { code, out, err, deps: made.deps, files: made.fs.files, bytes };
}
