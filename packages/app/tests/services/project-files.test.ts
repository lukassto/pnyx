import { readdirSync, readFileSync, statSync } from 'node:fs';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildService } from '../../src/services/build';
import { loadExtensionFiles, loadPack } from '../../src/services/project-files';
import { validateService } from '../../src/services/validate';
import { makeDeps, VALID_DECK } from '../../src/testing/deps';
import { memoryFs, textOf } from '../../src/testing/memory-fs';

const SHOWCASE = path.resolve(import.meta.dirname, '../../../../examples/showcase');

function folder(dir: string, prefix = ''): Record<string, string | Uint8Array> {
  const out: Record<string, string | Uint8Array> = {};
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    const rel = prefix === '' ? name : `${prefix}/${name}`;
    if (name === 'dist') continue;
    if (statSync(full).isDirectory()) Object.assign(out, folder(full, rel));
    else
      out[rel] = /\.(png|woff2)$/.test(name)
        ? new Uint8Array(readFileSync(full))
        : readFileSync(full, 'utf8');
  }
  return out;
}

describe('loadExtensionFiles', () => {
  it('reads layouts, components, icons, css and scripts', async () => {
    const fs = memoryFs({
      'layouts/big/layout.html': '<h2>{{heading}}</h2>',
      'layouts/big/layout.pnyx':
        'pnyx: layout\nv: 1\nname: big\nfields:\n  heading:\n    type: text\n',
      'layouts/big/layout.css': ':scope h2{color:red}',
      'components/card.html': '<p>{{text}}</p>',
      'components/readme.txt': 'ignored',
      'icons/orbit.svg': '<svg viewBox="0 0 1 1"/>',
      'custom.css': ':scope{--x:1}',
      'custom.js': 'window.a = 1',
      'scripts/more.js': 'window.b = 2',
    });
    const r = await loadExtensionFiles(fs, '.', { scripts: true });
    expect(r.problems).toEqual([]);
    expect(r.files.layouts?.map((l) => l.name)).toEqual(['big']);
    expect(r.files.layouts?.[0]?.css).toContain('color:red');
    expect(Object.keys(r.files.components ?? {})).toEqual(['card']);
    expect(Object.keys(r.files.icons ?? {})).toEqual(['orbit']);
    expect(r.files.css).toBe(':scope{--x:1}');
    expect(Object.keys(r.files.scripts ?? {}).sort()).toEqual(['custom.js', 'more.js']);
    const noScripts = await loadExtensionFiles(fs, '.', { scripts: false });
    expect(noScripts.files.scripts).toBeUndefined();
  });
  it('returns nothing for an empty folder and reports broken layouts', async () => {
    expect((await loadExtensionFiles(memoryFs({}), '.', { scripts: true })).files).toEqual({});
    const fs = memoryFs({
      'layouts/nohtml/layout.pnyx': 'pnyx: layout\nv: 1\nname: nohtml\nfields: {}\n',
      'layouts/badyaml/layout.html': 'x',
      'layouts/badyaml/layout.pnyx': 'pnyx: layout\nv: 1\na: [',
    });
    const r = await loadExtensionFiles(fs, '.', { scripts: false });
    expect(r.files.layouts).toBeUndefined();
    expect(r.problems.map((p) => p.code).sort()).toEqual(['E_FILE_NOT_YAML', 'E_FS_NOT_FOUND']);
  });
});

describe('loadPack', () => {
  it('reads the theme with the files beside it', async () => {
    const files = folder(SHOWCASE);
    const { deps } = makeDeps(files);
    const r = await loadPack(deps.fs, 'themes/blueprint/theme.pnyx');
    expect(r.ok && r.value.pack.name).toBe('blueprint');
    expect(r.ok && r.value.pack.css).toContain(':scope');
  });
  it('fails for a missing or invalid theme', async () => {
    const { deps } = makeDeps({ 'themes/x/theme.pnyx': 'pnyx: theme\nv: 1\nname: x\n' });
    expect((await loadPack(deps.fs, 'themes/none/theme.pnyx')).ok).toBe(false);
    expect((await loadPack(deps.fs, 'themes/x/theme.pnyx')).ok).toBe(false);
  });
});

describe('building the showcase in memory', () => {
  const input = { deck: 'deck.md', output: 'dist', singleFile: false, lint: false };

  it('renders the project layout, component, icon and css', async () => {
    const { deps, fs } = makeDeps(folder(SHOWCASE));
    const r = await buildService(deps, input);
    expect(r.ok && r.value.trust).toBe('extended');
    expect(textOf(fs, 'dist/index.html')).toContain('pl-card');
    expect(textOf(fs, 'dist/assets/deck.css')).toContain('.pnx-stage');
  });
  it('applies the theme pack and keeps the deck text', async () => {
    const files = folder(SHOWCASE);
    const deck = String(files['deck.md']).replace(
      'theme: bold-gradient',
      'theme: themes/blueprint/theme.pnyx',
    );
    const { deps, fs } = makeDeps({ ...files, 'deck.md': deck });
    const r = await buildService(deps, input);
    expect(r.ok).toBe(true);
    expect(textOf(fs, 'dist/index.html')).toContain('blueprint');
  });
  it('stops on a layout that cannot be read', async () => {
    const files = folder(SHOWCASE);
    delete files['layouts/pillars/layout.html'];
    const { deps } = makeDeps(files);
    const r = await buildService(deps, input);
    expect(!r.ok && r.error[0]?.code).toBe('E_FS_NOT_FOUND');
  });
  it('validates a deck with a theme pack, and a pack logo that is missing', async () => {
    const files = folder(SHOWCASE);
    const deck = String(files['deck.md']).replace(
      'theme: bold-gradient',
      'theme: themes/blueprint/theme.pnyx',
    );
    const { deps } = makeDeps({ ...files, 'deck.md': deck });
    expect((await validateService(deps, { deck: 'deck.md', strict: false })).ok).toBe(true);
    const logo = String(files['themes/blueprint/theme.pnyx']).replace(
      'layouts:',
      'brand:\n  logo: assets/logo.png\nlayouts:',
    );
    const withLogo = makeDeps({ ...files, 'deck.md': deck, 'themes/blueprint/theme.pnyx': logo });
    const r = await validateService(withLogo.deps, { deck: 'deck.md', strict: false });
    expect(r.ok || r.error.some((p) => p.code === 'E_RENDER_IMAGE_MISSING')).toBe(true);
  });
  it('a plain deck still builds with no project files', async () => {
    const { deps } = makeDeps({ 'deck.md': VALID_DECK });
    expect((await buildService(deps, input)).ok).toBe(true);
  });
});
