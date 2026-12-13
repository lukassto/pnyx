import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = path.resolve(import.meta.dirname, '../../../..');
const read = (file: string): string => readFileSync(path.join(root, file), 'utf8');

function pages(dir: string): string[] {
  return readdirSync(path.join(root, dir), { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.md') && statSync(path.join(root, dir, f)).isFile())
    .map((f) => `${dir}/${f}`.replaceAll('\\', '/'));
}

// docs/roadmap.md is a local planning file that is not tracked, so no check may depend on it.
const allDocs = pages('docs').filter((p) => p !== 'docs/roadmap.md');
const sections = ['tutorials', 'how-to', 'reference', 'explanation'];

describe('the documentation tree', () => {
  it('lists every tutorial, how-to, reference and explanation page in docs/README.md and llms.txt', () => {
    const index = read('docs/README.md');
    const llms = read('llms.txt');
    for (const page of allDocs.filter((p) => sections.some((s) => p.startsWith(`docs/${s}/`)))) {
      const rel = page.replace(/^docs\//, '');
      expect(index, `docs/README.md misses ${rel}`).toContain(`](${rel})`);
      expect(llms, `llms.txt misses ${page}`).toContain(`](${page})`);
    }
    expect(llms).toContain('](docs/glossary.md)');
  });

  it('has no wrong package names or licence wording that does not apply', () => {
    const files = [
      'README.md',
      'llms.txt',
      'AGENTS.md',
      'examples/README.md',
      ...allDocs,
    ];
    const bad = [
      [/\bnpx -y pnyx\b|\bnpx pnyx\b|npm (i|install)( -g)? pnyx\b/, 'unscoped package name'],
      [
        /is source-available|source-available under|PolyForm Noncommercial|noncommercial licen/i,
        'a licence model that does not apply',
      ],
    ] as const;
    for (const file of files) {
      const text = read(file);
      for (const [pattern, label] of bad) expect(text, `${file}: ${label}`).not.toMatch(pattern);
    }
  });
});

describe('README.md', () => {
  const readme = read('README.md');
  it('is short and has a quiet link row instead of badge images', () => {
    expect(readme.split('\n').length).toBeLessThanOrEqual(100);
    expect(readme).not.toMatch(/img\.shields\.io|actions\/workflows\/[^"]*badge\.svg/);
    expect(readme).toContain('https://lukassto.github.io/pnyx/');
    expect(readme).toContain('https://www.npmjs.com/package/@pnyx/cli');
  });
  it('carries the pronunciation, the demo and the licence line', () => {
    expect(readme).toContain('pnyx (p-niks)');
    expect(readme).toContain('assets/agent-demo-static.png');
    expect(readme).toContain('open source under the [MIT License]');
  });
  it('shows the animated showcase, which stays a self-contained SVG', () => {
    expect(readme).toContain('assets/readme-showcase.svg');
    expect(existsSync(path.join(root, 'assets/readme-showcase.svg'))).toBe(true);
    const svg = read('assets/readme-showcase.svg');
    expect(svg).not.toContain('<script');
    expect(svg.match(/https?:\/\/[^"'\s)]+/g)).toEqual(['http://www.w3.org/2000/svg']);
  });
  it('shows a quick start that names the scoped package', () => {
    expect(readme).toMatch(/npx @pnyx\/cli init/);
  });
});

describe('the glossary', () => {
  it('define the required terms', () => {
    const glossary = read('docs/glossary.md');
    for (const term of [
      'Brief',
      'Build step',
      'Deck',
      'Layout',
      'Lint rule',
      'Look',
      'Marks',
      'MCP tool',
      'Pin',
      'Pointer',
      'Plugin',
      'Safe area',
      'Schema version',
      'Skill',
      'Slide',
      'Speaker page',
      'Split view',
      'Stage',
      'Template',
      'Theme',
      'Theme pack',
      'Trust level',
      'Watermark',
    ]) {
      expect(glossary, term).toContain(`**${term}.**`);
    }
    expect(glossary).toContain('**`.pnyx` file.**');
  });
  it('keeps the local roadmap free of dates when it exists', () => {
    if (!existsSync(path.join(root, 'docs/roadmap.md'))) return;
    expect(read('docs/roadmap.md')).not.toMatch(/\b20\d\d\b|\bQ[1-4]\b|\bsoon\b/i);
  });
});

describe('relative links', () => {
  it('all resolve', () => {
    const r = spawnSync(process.execPath, [path.join(root, 'scripts/check-links.mjs')], {
      cwd: root,
      encoding: 'utf8',
    });
    expect(r.status, r.stderr).toBe(0);
  });
});

describe('the README images', () => {
  // A raw quote inside an attribute makes the whole SVG invalid, and GitHub then shows only the alt text.
  const tag = /<([a-zA-Z][\w:-]*)((?:\s+[\w:.-]+="[^"<]*")*)\s*\/?>/g;
  const svgs = readdirSync(path.join(root, 'assets'))
    .filter((f) => f.endsWith('.svg'))
    .map((f) => `assets/${f}`);
  it.each(svgs)('%s is well formed', (file) => {
    const text = read(file);
    expect(text.match(tag)?.length, file).toBe(text.match(/<[a-zA-Z]/g)?.length);
  });
  it('every image the README names exists', () => {
    const readme = read('README.md');
    for (const m of readme.matchAll(/(?:src|srcset)="(assets\/[^"]+)"/g))
      expect(existsSync(path.join(root, m[1]!)), m[1]).toBe(true);
  });
});
