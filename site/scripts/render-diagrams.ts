// Draws the ```mermaid blocks of the published docs pages into site/diagram-cache, one JSON file per
// diagram with a light and a dark SVG. The cache is committed, so a build without Chromium (the Pages
// job) still shows pictures. Only a missing entry needs Playwright and Mermaid: they are found in the
// workspace (dev dependencies of @pnyx/cli). Without them the build goes on and the pages show the
// Mermaid source as a code block. Use --force to draw everything again.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sanitizeSvg } from '@pnyx/core';
import { extractMermaid } from '../../scripts/diagrams-lib.mjs';
import { openMermaid } from '../../scripts/diagrams-browser.mjs';
import { DOC_PAGES } from '../src/config/docs-map.ts';
import { DIAGRAM_RECIPE, diagramKey, mermaidConfig } from '../src/lib/docs-diagrams.ts';
import type { DiagramEntry, DiagramMode } from '../src/lib/docs-diagrams.ts';
import { presentPages, preparePage } from '../src/lib/docs-pages.ts';
import { cachePath, readCache } from './diagram-cache.ts';

const siteDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const rootDir = resolve(siteDir, '..');
const MODES: DiagramMode[] = ['light', 'dark'];

/** Every distinct Mermaid source of the published pages. */
export function collectSources(root: string = rootDir): string[] {
  const sources = new Set<string>();
  for (const page of presentPages(root, DOC_PAGES)) {
    for (const block of extractMermaid(preparePage(root, page).body)) sources.add(block.source);
  }
  return [...sources];
}

export async function renderDiagrams(force: boolean): Promise<{ drawn: number; cached: number; failed: number }> {
  const todo = collectSources().filter((source) => force || readCache(diagramKey(source)) === undefined);
  const total = collectSources().length;
  if (todo.length === 0) return { drawn: 0, cached: total, failed: 0 };
  const session = await openMermaid();
  if ('skip' in session) {
    console.warn(`render-diagrams: ${todo.length} diagram(s) are not drawn, ${session.skip}. The pages show the Mermaid source.`);
    return { drawn: 0, cached: total - todo.length, failed: todo.length };
  }
  let drawn = 0;
  let failed = 0;
  try {
    for (const source of todo) {
      const key = diagramKey(source);
      const svgs: Partial<Record<DiagramMode, string>> = {};
      for (const mode of MODES) {
        const result = await session.draw(source, mermaidConfig(mode), `pnyx-dg-${key.slice(0, 8)}-${mode[0]}`);
        const clean = result.svg === undefined ? undefined : sanitizeSvg(result.svg);
        if (clean === undefined || clean.error !== undefined) {
          console.warn(`render-diagrams: ${mode} drawing failed: ${result.error ?? clean?.error ?? 'unknown error'}\n${source.split('\n')[0]}`);
          break;
        }
        svgs[mode] = clean.svg;
      }
      if (svgs.light === undefined || svgs.dark === undefined) {
        failed += 1;
        continue;
      }
      const entry: DiagramEntry = { recipe: DIAGRAM_RECIPE, mermaid: session.mermaidVersion, light: svgs.light, dark: svgs.dark };
      mkdirSync(dirname(cachePath(key)), { recursive: true });
      writeFileSync(cachePath(key), `${JSON.stringify(entry)}\n`);
      drawn += 1;
    }
  } finally {
    await session.close();
  }
  return { drawn, cached: total - todo.length, failed };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = await renderDiagrams(process.argv.includes('--force'));
  console.log(`render-diagrams: ${result.drawn} drawn, ${result.cached} from the cache, ${result.failed} failed`);
}
