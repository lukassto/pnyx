/* eslint-disable @typescript-eslint/require-await -- the check interface is async, most checks only read values */
// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { FONT_MANIFEST, resolveTheme } from '@pnyx/render';
import { APP_DEFAULTS } from '../../config/defaults';
import { ok, bad, info, warn } from './types';
import type { CheckDef } from './types';

const MIN_NODE: readonly [number, number] = [22, 14];

export function nodeOk(version: string): boolean {
  const [major = 0, minor = 0] = version.replace(/^v/, '').split('.').map(Number);
  return major > MIN_NODE[0] || (major === MIN_NODE[0] && minor >= MIN_NODE[1]);
}

const PLAYWRIGHT_ENV = [
  'PLAYWRIGHT_BROWSERS_PATH',
  'PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH',
  'PLAYWRIGHT_CHROMIUM_CHANNEL',
  'PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD',
];

/** Environment and optional parts. A missing optional part is a warning, a broken core a failure. */
export const ENV_CHECKS: readonly CheckDef[] = [
  {
    id: 'node',
    group: 'environment',
    summary: `Node.js is at least ${MIN_NODE.join('.')}, the range of the package engines.`,
    results: 'ok, fail',
    run: async (c) => {
      const v = c.deps.system.nodeVersion();
      return nodeOk(v) ? { ...ok(v) } : bad(v, `Install Node.js ${MIN_NODE.join('.')} or newer.`);
    },
  },
  {
    id: 'config',
    group: 'environment',
    summary: 'The config file was found and is valid.',
    results: 'ok',
    run: async (c) => ok(c.configFile ?? ''),
  },
  {
    id: 'write',
    group: 'environment',
    summary: 'The project folder accepts new files, and paths stay inside it.',
    results: 'ok, fail',
    run: async (c) =>
      (await c.deps.system.writable(c.deps.fs))
        ? ok(c.deps.fs.root)
        : bad(c.deps.fs.root, 'Run pnyx in a folder you may write to.'),
  },
  {
    id: 'fonts',
    group: 'environment',
    summary: 'The embedded fonts are present in the render package.',
    results: 'ok, fail',
    run: async () =>
      FONT_MANIFEST.length > 0 && FONT_MANIFEST.every((f) => f.data.length > 0)
        ? ok(String(FONT_MANIFEST.length))
        : bad('0', 'Install `@pnyx/render` again.'),
  },
  {
    id: 'render',
    group: 'environment',
    summary: 'A built-in theme resolves, so the renderer works.',
    results: 'ok, fail',
    run: async () =>
      resolveTheme('cyan-mint').ok ? ok() : bad('', 'Install `@pnyx/render` again.'),
  },
  {
    id: 'playwright',
    group: 'optional',
    summary: 'playwright-core is installed. It is needed for render, lint and PDF export.',
    results: 'ok, warn',
    run: async (c) =>
      (await c.deps.browser.probe()).playwright
        ? ok()
        : warn('', 'Run "npm install -D playwright-core" for render, lint and export.'),
  },
  {
    id: 'chromium',
    group: 'optional',
    summary: 'A Chromium that Playwright can start is installed.',
    results: 'ok, warn',
    run: async (c) => {
      const probe = await c.deps.browser.probe();
      return probe.chromium
        ? ok(probe.detail)
        : warn(probe.detail, 'Run "npx playwright install chromium".');
    },
  },
  {
    id: 'playwright.env',
    group: 'optional',
    summary:
      'Which PLAYWRIGHT_* variables are set, because they change where Chromium is looked for.',
    results: 'ok, info',
    run: async (c) => {
      const set = PLAYWRIGHT_ENV.filter((n) => (c.deps.system.env(n) ?? '') !== '');
      return set.length === 0 ? ok() : info(set.join(', '));
    },
  },
  {
    id: 'pdf-lib',
    group: 'optional',
    summary:
      'The PDF library for outlines, notes, step pages and handouts in PDF export is installed.',
    results: 'ok, warn',
    run: async (c) =>
      (await c.deps.pdf.available())
        ? ok()
        : warn('', 'Run "npm install -D @cantoo/pdf-lib" for PDF outlines and handouts.'),
  },
  {
    id: 'fontkit',
    group: 'optional',
    summary:
      'The font library for handouts with Cyrillic or other non-Latin text is installed. Latin handouts need only pdf-lib.',
    results: 'ok, warn',
    run: async (c) =>
      (await c.deps.system.hasModule('@cantoo/fontkit'))
        ? ok()
        : warn('', 'Run "npm install -D @cantoo/fontkit" for handouts with non-Latin text.'),
  },
  {
    id: 'mermaid',
    group: 'optional',
    summary:
      'Mermaid is installed. Decks with diagram slides need it, and Playwright, at build time. Built decks need neither.',
    results: 'ok, warn',
    run: async (c) =>
      (await c.deps.system.hasModule('mermaid'))
        ? ok()
        : warn('', 'Run "npm install -D mermaid" to build decks with diagram slides.'),
  },
  {
    id: 'pptx',
    group: 'optional',
    summary:
      'The PowerPoint writer is part of pnyx, so export pptx needs only Playwright and a browser.',
    results: 'ok',
    run: async () => ok('built in'),
  },
  {
    id: 'lint',
    group: 'optional',
    summary: 'The browser lint package is installed.',
    results: 'ok, warn',
    run: async (c) =>
      (await c.deps.system.hasModule('@pnyx/lint'))
        ? ok()
        : warn('', 'Run `npm install -D @pnyx/lint` for the lint gate.'),
  },
  {
    id: 'mcp',
    group: 'optional',
    summary: 'The MCP server package is installed.',
    results: 'ok, warn',
    run: async (c) =>
      (await c.deps.system.hasModule('@pnyx/mcp'))
        ? ok()
        : warn('', 'Run `npm install -D @pnyx/mcp` to use pnyx mcp.'),
  },
  {
    id: 'package.provenance',
    group: 'install',
    summary:
      'Points at `npm audit signatures`, which checks the registry signatures and provenance. pnyx never runs it.',
    results: 'info',
    run: async () => info('Run "npm audit signatures" in your project to check provenance.'),
  },
  {
    id: 'watermark',
    group: 'project',
    summary:
      'Shows whether the pnyx mark is drawn from the config, PNYX_WATERMARK and --no-watermark. It is information only.',
    results: 'info',
    run: async (c) => info(c.watermark ? 'on' : 'off'),
  },
  {
    id: 'serve.lan',
    group: 'environment',
    summary: 'The config does not make the server listen on the network by default.',
    results: 'ok, warn',
    run: async (c) =>
      c.lan
        ? warn(
            'serve.lan is on',
            `Anyone on the network can load the deck. Remove serve.lan from ${APP_DEFAULTS.files.config}.`,
          )
        : ok(),
  },
];
