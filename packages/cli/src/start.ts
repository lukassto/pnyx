// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { constants } from 'node:os';
import * as nodePath from 'node:path';
import process from 'node:process';
import { SKILL_DEFAULTS } from '@pnyx/app';
import {
  createGit,
  createLog,
  createNodeDeps,
  createNodeFs,
  createWindowLauncher,
} from '@pnyx/app/node';
import { createAgents } from './adapters/agents';
import { createOpener } from './adapters/opener';
import { createMcpLoader } from './adapters/mcp-loader';
import { createHttpServer } from './adapters/server/app';
import { createNetwork, createWatcher } from './adapters/watcher';
import { createRegistry } from './adapters/registry';
import { createTerminal } from './adapters/terminal';
import { useColor } from './cli/color';
import { abortOnSignals } from './cli/interrupt';
import { isBrokenPipe, debugOn, unexpectedText } from './cli/crash';
import { ui } from './messages/ui';
import { createWizardPorts } from './wizard/node-ports';
import type { FoundConfig, Host } from './cli/host';
import { run } from './main';
import { CLI_DEFAULTS } from './config/defaults';
import { findConfigFile } from './adapters/config-finder';
import { readVersion } from './adapters/version';
import { ANSI } from './term/ansi';

/** The skill that ships in this package, copied there at build time. Absent in a clone that was not built. */
const skillFolder = fileURLToPath(
  new URL(`../${SKILL_DEFAULTS.packageDir}/${SKILL_DEFAULTS.dirName}`, import.meta.url),
);

/** Composition root: the only place where real ports are chosen. */
const host: Host = {
  cwd: process.cwd(),
  version: await readVersion(),
  pathApi: nodePath,
  color: useColor({ env: (n) => process.env[n], tty: process.stderr.isTTY }),
  signal: interruptSignal(),
  env: (name) => process.env[name],
  stdout: (text) => void process.stdout.write(text),
  stderr: (text) => void process.stderr.write(text),
  stdoutBytes: (bytes) => void process.stdout.write(bytes),
  now: () => Date.now(),
  tty: {
    terminal: () => ({
      stdinTTY: process.stdin.isTTY,
      stdoutTTY: process.stdout.isTTY,
      stderrTTY: process.stderr.isTTY,
      columns: process.stdout.columns || process.stderr.columns || 80,
      rows: process.stdout.rows || process.stderr.rows || 24,
    }),
    platform: process.platform,
    every: (ms, fn) => {
      const timer = setInterval(fn, ms);
      timer.unref();
      return () => {
        clearInterval(timer);
      };
    },
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    quit: () => void process.emit('SIGINT'),
  },
  isDirectory: (path) =>
    stat(path).then(
      (s) => s.isDirectory(),
      () => false,
    ),
  findConfig: (start, explicit): Promise<FoundConfig | undefined> =>
    findConfigFile({ readFile: (p) => readFile(p, 'utf8'), path: nodePath }, start, explicit),
  createDeps(root, log) {
    return {
      ...createNodeDeps({
        root,
        env: process.env,
        process,
        log: createLog(log.write, log),
      }),
      skillSource: createNodeFs(skillFolder),
      wizard: createWizardPorts(process),
      git: createGit(root),
      opener: createOpener(process.platform),
      windows: createWindowLauncher({ platform: process.platform, env: process.env }),
      server: createHttpServer(),
      watcher: createWatcher(),
      network: createNetwork(),
      mcp: createMcpLoader(),
      registry: createRegistry(),
      terminal: createTerminal({ input: process.stdin, output: process.stderr }),
      agents: createAgents({
        platform: process.platform,
        path: process.env.PATH,
        pathExt: process.env.PATHEXT,
        server: [process.execPath, ...process.execArgv, process.argv[1] ?? '', 'mcp'],
      }),
    };
  },
};

function interruptSignal(): AbortSignal {
  return abortOnSignals({
    on: (name, listener) => process.on(name, listener),
    // On a terminal the line goes over the live region or the key line of the dev screen.
    write: (text) =>
      void process.stderr.write(process.stderr.isTTY ? ANSI.eraseWholeLine + text : text),
    exit: (code) => process.exit(code),
    later: (fn, ms) => void setTimeout(fn, ms).unref(),
    number: (name) => constants.signals[name],
    message: ui('interrupted'),
    graceMs: CLI_DEFAULTS.shutdownGraceMs,
  });
}

// A closed pipe (`pnyx schema deck | head -1`) ends the run quietly instead of with a stack trace.
for (const stream of [process.stdout, process.stderr])
  stream.on('error', (error) => {
    if (isBrokenPipe(error)) process.exit(CLI_DEFAULTS.exit.ok);
    throw error;
  });

// A spinner hides the cursor. Whatever ends the process, the cursor comes back.
process.on('exit', () => {
  if (process.stderr.isTTY) process.stderr.write(ANSI.showCursor);
});

const args = process.argv.slice(2);
try {
  process.exitCode = await run(args, host);
} catch (error) {
  process.stderr.write(
    unexpectedText(
      error,
      debugOn(args, (n) => process.env[n]),
    ),
  );
  process.exitCode = CLI_DEFAULTS.exit.failure;
}
