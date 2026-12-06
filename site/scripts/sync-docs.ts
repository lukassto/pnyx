// Copies the published pages of ../docs into the generated content collection. The repository
// files stay the single source: this adds the front matter Starlight needs and rewrites relative
// links to site routes. Output is git-ignored. Pages whose source file is missing are skipped.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DOC_PAGES } from '../src/config/docs-map.ts';
import { SITE } from '../src/config/site.ts';
import { presentPages, preparePage } from '../src/lib/docs-pages.ts';
import { applyDiagrams } from '../src/lib/docs-diagrams.ts';
import { frontmatter, rewriteLinks } from '../src/lib/docs-transform.ts';
import { readCache } from './diagram-cache.ts';

const siteDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const rootDir = resolve(siteDir, '..');
const outDir = join(siteDir, 'src', 'content', 'docs');

const llmsNote = `\n\n## For AI agents\n\nThis site publishes [llms.txt](${SITE.base}/llms.txt), [llms-full.txt](${SITE.base}/llms-full.txt) and a Markdown copy of every page: add \`index.md\` to the address of a page.\n`;

export function syncDocs(): number {
  rmSync(outDir, { recursive: true, force: true });
  const present = presentPages(rootDir, DOC_PAGES, (m) => { console.warn(`sync-docs: ${m}`); });
  const ctx = { base: SITE.base, repoBlobUrl: SITE.repoBlobUrl, pages: present };
  for (const page of present) {
    const prepared = preparePage(rootDir, page, (m) => { console.warn(`sync-docs: ${m}`); });
    const head = frontmatter({
      title: prepared.title,
      description: prepared.description,
      editUrl: `${SITE.repoBlobUrl}/${page.source}`,
    });
    const target = join(outDir, `${page.slug}.md`);
    mkdirSync(dirname(target), { recursive: true });
    // Mermaid blocks become inline SVG here. The Markdown copies for llms.txt keep the source text.
    const linked = rewriteLinks(prepared.body, page.source, ctx);
    const body = applyDiagrams(linked, readCache, (m) => { console.warn(`sync-docs: ${page.source}: ${m}`); }).trimStart();
    writeFileSync(target, `${head}${body}${page.llmsNote ? llmsNote : ''}`);
  }
  return present.length;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(`sync-docs: ${syncDocs()} pages written to ${outDir}`);
}
