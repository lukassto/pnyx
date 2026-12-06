// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { errorIssue, fail, ok, sanitizeSvg } from '@pnyx/core';
import type { Issue } from '@pnyx/core';
import { DIAGRAM_ID_ROOT, diagramKey } from '@pnyx/render';
import type { DiagramRequest } from '@pnyx/render';
import { asProblems } from '../errors';
import type { BrowserPort, DiagramDrawPort, FsPort } from '../ports';
import { INLINE_PROPS, drawInPage } from './diagram-page';
import type { PageRequest } from './diagram-page';
import { mermaidConfig } from './diagram-theme';
import { APP_DEFAULTS } from '../config/defaults';

const CACHE = APP_DEFAULTS.files.diagramCache;
/** Part of every cache key: raise it when `mermaidConfig` or the page script changes the picture. */
const RECIPE = 'pnyx-1';

export interface DiagramDeps {
  readonly browser: BrowserPort;
  readonly fs: FsPort;
  /** Absolute folder that `mermaid` is resolved from: the project, then its parents. */
  readonly from: string;
  /** Replaces the lookup of the `mermaid` package. For tests. */
  readonly locate?: (from: string) => Promise<Found | undefined>;
}

interface Found {
  readonly script: string;
  readonly version: string;
}

/** Finds the optional `mermaid` package of the project. Undefined when it is not installed. */
async function findMermaid(from: string): Promise<Found | undefined> {
  // The project first, then the place this package is installed in (where a peer lives).
  for (const base of [`${from}/package.json`, import.meta.url]) {
    try {
      const require = createRequire(base);
      const script = require.resolve('mermaid/dist/mermaid.min.js');
      const manifest = require.resolve('mermaid/package.json');
      const version = (JSON.parse(await readFile(manifest, 'utf8')) as { version?: string })
        .version;
      return { script, version: version ?? 'unknown' };
    } catch {
      // Try the next place.
    }
  }
  return undefined;
}

const fontCss = (request: DiagramRequest): string =>
  request.fonts
    .map(
      (f) =>
        `@font-face{font-family:'${f.family}';src:url(data:font/woff2;base64,${f.data}) format('woff2');font-weight:${f.weights[0]} ${f.weights[1]};font-display:block}`,
    )
    .join('');

const noRenderer = (detail: string): Issue =>
  errorIssue('E_RENDER_DIAGRAM_NO_RENDERER', { detail }, { path: 'source' });

type Session = Extract<Awaited<ReturnType<BrowserPort['launch']>>, { ok: true }>['value'];

/** Draws one diagram in a fresh page. Returns the issue when it failed, else fills `out` and the cache. */
async function drawOne(
  deps: DiagramDeps,
  session: Session,
  pageUrl: string,
  { request, key }: { request: DiagramRequest; key: string },
  out: Map<string, string>,
): Promise<Issue | undefined> {
  const page = await session.newPage({ width: 1920, height: 1080 });
  try {
    await page.goto(pathToFileURL(pageUrl).href);
    const payload: PageRequest = {
      config: mermaidConfig(request.tokens),
      source: request.source,
      id: DIAGRAM_ID_ROOT,
      fontCss: fontCss(request),
      families: request.fonts.map((f) => f.family),
    };
    const run = `(${drawInPage.toString()})(${JSON.stringify(payload)}, ${JSON.stringify(INLINE_PROPS)})`;
    const drawn = await page.evaluate<{ svg?: string; error?: string }>(run);
    if (drawn.svg === undefined)
      return errorIssue(
        'E_RENDER_DIAGRAM_FAILED',
        { detail: drawn.error ?? 'unknown error' },
        { path: 'source' },
      );
    const clean = sanitizeSvg(drawn.svg);
    if (clean.error !== undefined)
      return errorIssue('E_RENDER_DIAGRAM_UNSAFE', { detail: clean.error }, { path: 'source' });
    out.set(request.slide, clean.svg);
    await deps.fs.writeText(`${CACHE}/${key}.svg`, clean.svg);
    return undefined;
  } finally {
    await page.close();
  }
}

/**
 * Draws diagrams with Mermaid in a headless browser, at build time. The `mermaid` package is an
 * optional peer: it is read from the project's node_modules and loaded by file URL into a blank
 * page. Results are sanitized and cached by a hash of the source, the theme tokens and the Mermaid
 * version, so an unchanged diagram costs no browser at all.
 */
export function createDiagramRenderer(deps: DiagramDeps): DiagramDrawPort {
  return {
    async draw(requests) {
      const found = await (deps.locate ?? findMermaid)(deps.from);
      // The key holds the Mermaid version and recipe, so an upgrade redraws instead of serving old pictures.
      const version = found === undefined ? 'none' : `mermaid ${found.version} ${RECIPE}`;
      const out = new Map<string, string>();
      const misses: { request: DiagramRequest; key: string }[] = [];
      for (const request of requests) {
        const key = diagramKey(request, version);
        const cached =
          found === undefined ? undefined : await deps.fs.readText(`${CACHE}/${key}.svg`);
        if (cached?.ok === true) out.set(request.slide, cached.value);
        else misses.push({ request, key });
      }
      if (misses.length === 0) return ok(out);
      if (found === undefined)
        return fail(asProblems([noRenderer('The package "mermaid" is not installed.')]));
      const session = await deps.browser.launch();
      if (!session.ok)
        return fail(asProblems([noRenderer('Playwright or Chromium is not available.')]));
      const issues: Issue[] = [];
      try {
        const html = `<!doctype html><meta charset="utf-8"><body><div id="host"></div><script src="${pathToFileURL(found.script).href}"></script>`;
        // One page serves every diagram, only the drawing call changes per request.
        await deps.fs.writeText(`${CACHE}/page.html`, html);
        const abs = await deps.fs.absolute(`${CACHE}/page.html`);
        if (!abs.ok) return fail(abs.error);
        for (const { request, key } of misses) {
          const issue = await drawOne(deps, session.value, abs.value, { request, key }, out);
          if (issue === undefined) continue;
          issues.push(issue);
        }
      } finally {
        await session.value.close();
      }
      return issues.length > 0 ? fail(asProblems(issues)) : ok(out);
    },
  };
}
