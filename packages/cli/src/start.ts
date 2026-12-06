// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { readFile, stat } from 'node:fs/promises';
import { constants } from 'node:os';
import * as nodePath from 'node:path';
import process from 'node:process';
import { createGit, createLog, createNodeDeps, createWindowLauncher } from '@pnyx/app/node';
import { createAgents } from './adapters/agents';
import { createOpener } from './adapters/opener';
import { createMcpLoader } from './adapters/mcp-loader';
import { createHttpServer } from './adapters/server/app';
import { createNetwork, createWatcher } from './adapters/watcher';
import { createRegistry } from './adapters/registry';
import { createTerminal } from './adapters/terminal';
import { useColor } from './cli/color';
import { isBrokenPipe, debugOn, unexpectedText } from './cli/crash';
import { ui } from './messages/ui';
import { createWizardPorts } from './wizard/node-ports';
import type { FoundConfig, Host } from './cli/host';
import { run } from './main';
import { CLI_DEFAULTS } from './config/defaults';
import { findConfigFile } from './adapters/config-finder';
import { readVersion } from './adapters/version';

/** Composition root: the only place where real ports are chosen. */
const host: Host = {
  cwd: process.cwd(),
  version: await readVersion(),
  pathApi: nodePath,
  color: useColor({ env: (n) => process.env[n], tty: process.stderr.isTTY }),
  signal: abortOnSignals(),
  env: (name) => process.env[name],
  stdout: (text) => void process.stdout.write(text),
  stderr: (text) => void process.stderr.write(text),
  stdoutBytes: (bytes) => void process.stdout.write(bytes),
  now: () => Date.now(),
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

function abortOnSignals(): AbortSignal {
  const controller = new AbortController();
  let interrupted = false;
  for (const name of ['SIGINT', 'SIGTERM'] as const)
    process.on(name, () => {
      // A second Ctrl+C leaves at once, whatever the command is still doing.
      if (interrupted) process.exit(128 + constants.signals[name]);
      interrupted = true;
      if (name === 'SIGINT') process.stderr.write(`${ui('interrupted')}\n`);
      controller.abort();
      // Commands that wait for input, such as `pnyx mcp`, never look at the signal. Without this
      // the first SIGTERM would be swallowed and the process would stay until its input closes.
      setTimeout(
        () => process.exit(128 + constants.signals[name]),
        CLI_DEFAULTS.shutdownGraceMs,
      ).unref();
    });
  return controller.signal;
}

// A closed pipe (`pnyx schema deck | head -1`) ends the run quietly instead of with a stack trace.
for (const stream of [process.stdout, process.stderr])
  stream.on('error', (error) => {
    if (isBrokenPipe(error)) process.exit(CLI_DEFAULTS.exit.ok);
    throw error;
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
