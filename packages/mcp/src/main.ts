// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import * as nodePath from 'node:path';
import process from 'node:process';
import { StdioServerTransport } from '@modelcontextprotocol/server/stdio';
import { createNodeDeps } from '@pnyx/app/node';
import { MCP_DEFAULTS } from './config/defaults';
import { trustCeiling } from './config/ceiling';
import { createAppServices } from './services/app-services';
import { createPnyxServer } from './server/create';
import type { ServerOptions } from './ports';

/** Reads the version of this package, so the server reports what is installed. */
async function readVersion(): Promise<string> {
  const url = new URL('../package.json', import.meta.url);
  const text = await readFile(url, 'utf8').catch(() => '{}');
  const version = (JSON.parse(text) as { version?: unknown }).version;
  return typeof version === 'string' ? version : '0.0.0';
}

/**
 * Composition root: chooses the real ports and serves MCP over stdio until the input closes. The
 * workspace root is `PNYX_MCP_ROOT` or the folder the client started the server in.
 */
export async function startServer(): Promise<void> {
  const root = nodePath.resolve(process.env[MCP_DEFAULTS.env.root] ?? process.cwd());
  const deps = createNodeDeps({
    root,
    env: process.env,
    process,
    // stdout carries the protocol, so the log goes to stderr and steps stay quiet.
    log: { step: () => undefined, warn: (text) => void process.stderr.write(`${text}\n`) },
  });
  const options: ServerOptions = {
    version: await readVersion(),
    maxTrust: trustCeiling(process.env[MCP_DEFAULTS.env.maxTrust]),
    hidePaths: [root, homedir()],
  };
  const server = createPnyxServer(createAppServices(deps), options);
  await server.connect(new StdioServerTransport());
}
