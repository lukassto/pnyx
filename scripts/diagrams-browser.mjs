// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Mermaid in headless Chromium for repository tooling (`pnpm docs:diagrams` and the site build).
// The drawing function is a copy of `drawInPage` in packages/app/src/node/diagram-page.ts: the
// CLI package cannot be imported from scripts, and its adapter is bound to the deck ports. Keep the
// two in step when the CLI recipe changes.
/* global document, window, getComputedStyle, XMLSerializer */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
// Where the optional tooling may live: mermaid and playwright-core are dev dependencies of the CLI.
const SEARCH = ['packages/cli', '.', 'site'].map((d) => join(root, d, 'package.json'));

/** Resolves a module path from the workspace folders that may have it. Undefined when none has. */
export function locate(specifier) {
  for (const base of SEARCH) {
    try {
      return createRequire(base).resolve(specifier);
    } catch {
      // Try the next folder.
    }
  }
  return undefined;
}

/** Properties copied from computed style to presentation attributes (value that needs no attribute). */
const INLINE_PROPS = [
  ['fill', ''],
  ['stroke', ''],
  ['stroke-width', ''],
  ['stroke-dasharray', 'none'],
  ['stroke-linecap', 'butt'],
  ['stroke-linejoin', 'miter'],
  ['opacity', '1'],
  ['fill-opacity', '1'],
  ['stroke-opacity', '1'],
  ['font-size', ''],
  ['font-weight', '400'],
  ['font-style', 'normal'],
  ['text-anchor', 'start'],
  ['dominant-baseline', 'auto'],
];

/* Runs inside the page, as a string. Touches only its arguments and browser globals. */
async function drawInPage(request, props) {
  try {
    if (request.fontCss) {
      const style = document.createElement('style');
      style.textContent = request.fontCss;
      document.head.appendChild(style);
      await Promise.all(request.families.map((f) => document.fonts.load(`28px "${f}"`)));
    }
    await document.fonts.ready;
    window.mermaid.initialize(request.config);
    await window.mermaid.parse(request.source);
    const drawn = await window.mermaid.render(request.id, request.source);
    const host = document.getElementById('host');
    host.innerHTML = drawn.svg;
    const svg = host.querySelector('svg');
    if (svg === null) return { error: 'Mermaid returned no SVG.' };
    for (const el of Array.from(
      svg.querySelectorAll('path,rect,circle,ellipse,line,polyline,polygon,text,tspan'),
    )) {
      const computed = getComputedStyle(el);
      for (const [name, plain] of props) {
        const value = computed.getPropertyValue(name).trim();
        if (value === '' || value === plain) continue;
        el.setAttribute(name, value);
      }
    }
    svg.querySelectorAll('style,[style]').forEach((el) => {
      if (el.tagName.toLowerCase() === 'style') el.remove();
      else el.removeAttribute('style');
    });
    const box = svg.getBoundingClientRect();
    if (svg.getAttribute('viewBox') === null)
      svg.setAttribute('viewBox', `0 0 ${Math.ceil(box.width)} ${Math.ceil(box.height)}`);
    const out = new XMLSerializer().serializeToString(svg);
    host.innerHTML = '';
    document.getElementById(request.id)?.remove();
    document.getElementById(`d${request.id}`)?.remove();
    return { svg: out, width: Math.ceil(box.width), height: Math.ceil(box.height) };
  } catch (error) {
    const text = error instanceof Error ? error.message : String(error);
    return { error: text.split('\n').slice(0, 3).join(' ') };
  }
}

/** Mermaid's parse in the page: undefined when the source is valid, else the message. */
async function parseInPage(source) {
  try {
    window.mermaid.initialize({ startOnLoad: false, logLevel: 'fatal' });
    await window.mermaid.parse(source);
    return undefined;
  } catch (error) {
    return (error instanceof Error ? error.message : String(error))
      .split('\n')
      .slice(0, 3)
      .join(' ');
  }
}

/**
 * Opens headless Chromium with Mermaid loaded.
 * Returns `{ skip: reason }` when Playwright, Mermaid or Chromium is missing, else the session.
 */
export async function openMermaid() {
  const script = locate('mermaid/dist/mermaid.min.js');
  if (script === undefined)
    return { skip: 'the package "mermaid" is not installed (it is a dev dependency of @pnyx/app)' };
  const pw = locate('playwright-core');
  if (pw === undefined) return { skip: 'the package "playwright-core" is not installed' };
  let browser;
  try {
    const { chromium } = await import(pathToFileURL(pw).href).then((m) => m.default ?? m);
    browser = await chromium.launch();
  } catch {
    return { skip: 'Chromium is not available (run: pnpm exec playwright install chromium)' };
  }
  const mermaidVersion = JSON.parse(
    readFileSync(
      locate('mermaid/package.json') ?? script.replace(/dist.*$/, 'package.json'),
      'utf8',
    ),
  ).version;
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  await page.setContent('<!doctype html><meta charset="utf-8"><body><div id="host"></div>');
  await page.addScriptTag({ path: script });
  return {
    mermaidVersion,
    parse: (source) => page.evaluate(`(${parseInPage.toString()})(${JSON.stringify(source)})`),
    /** Draws one diagram. `config` is a Mermaid config, `fontCss` optional @font-face rules. */
    draw: (source, config, id, fonts) =>
      page.evaluate(
        `(${drawInPage.toString()})(${JSON.stringify({ config, source, id, fontCss: fonts?.css ?? '', families: fonts?.families ?? [] })}, ${JSON.stringify(INLINE_PROPS)})`,
      ),
    close: () => browser.close(),
  };
}
