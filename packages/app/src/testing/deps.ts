// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { fakeAgents } from './agents';
import { ok } from '@pnyx/core';
import { createRenderer } from '../node/renderer';
import { failWith } from '../errors';
import type { BrowserPort, LintPort, PdfPort, ServeDeps, ServerPort, WatchPort } from '../ports';
import { memoryFs } from './memory-fs';

export const noBrowser: BrowserPort = {
  launch: () => Promise.resolve(failWith('E_CLI_DEP_PLAYWRIGHT')),
  probe: () => Promise.resolve({ playwright: false, chromium: false, detail: '' }),
};
const noPdf: PdfPort = {
  available: () => Promise.resolve(false),
  merge: () => Promise.resolve(failWith('E_CLI_DEP_PDFLIB')),
  annotate: () => Promise.resolve(failWith('E_CLI_DEP_PDFLIB')),
  handout: () => Promise.resolve(failWith('E_CLI_DEP_PDFLIB')),
};
export const noLint: LintPort = { run: () => Promise.resolve(failWith('E_CLI_DEP_LINT')) };
const noServer: ServerPort = {
  start: () => Promise.resolve(failWith('E_CLI_SERVE_PORT_IN_USE', { port: 0 })),
};
const noWatch: WatchPort = { watch: () => () => undefined };

export const VALID_DECK = `---
title: Test deck
lang: en
---

::: title
id: opening
title: Test deck
:::

Notes:
Say hello.

---

::: statement
id: point
text: One point only.
:::

Notes:
Pause here.
`;

/** Service deps over an in-memory folder. Pass overrides for the ports a test cares about. */
export function makeDeps<Extra extends object = object>(
  files: Record<string, string | Uint8Array> = { 'deck.md': VALID_DECK },
  over: Partial<ServeDeps> & Partial<Extra> = {},
) {
  const fs = memoryFs(files);
  const steps: string[] = [];
  const deps: ServeDeps & Partial<Extra> = {
    fs,
    clock: { now: () => 1000 },
    log: { step: (t) => void steps.push(t), warn: (t) => void steps.push(`warn ${t}`) },
    renderer: createRenderer(),
    browser: noBrowser,
    pdf: noPdf,
    lint: noLint,
    system: {
      nodeVersion: () => 'v22.14.0',
      platform: () => 'linux',
      env: () => undefined,
      hasModule: () => Promise.resolve(false),
      writable: () => Promise.resolve(true),
      pid: () => 4242,
      alive: () => false,
      scriptPath: () => '/work/node_modules/.bin/pnyx',
      home: () => '/home/test',
      interactive: () => false,
      readStdin: () => Promise.resolve(''),
      terminal: () => ({
        stdinTTY: false,
        stdoutTTY: false,
        stderrTTY: false,
        columns: 80,
        rows: 24,
      }),
      writeNew: () => Promise.resolve(undefined),
    },
    server: noServer,
    watcher: noWatch,
    network: { lanAddresses: () => ['192.168.1.20'] },
    mcp: { start: () => Promise.resolve(ok(undefined)) },
    terminal: { confirm: () => Promise.resolve(false) },
    agents: fakeAgents(),
    registry: {
      package: () => Promise.resolve(ok({ tags: { latest: '0.0.0' } })),
      text: () => Promise.resolve(ok('')),
    },
    ...over,
  };
  return { deps, fs, steps };
}
