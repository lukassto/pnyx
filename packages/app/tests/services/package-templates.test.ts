import { readFileSync, readdirSync, statSync } from 'node:fs';
import * as path from 'node:path';
import { parseDeck } from '@pnyx/core';
import { describe, expect, it } from 'vitest';
import { createNodeFs } from '../../src/node/fs-node';
import { initService } from '../../src/services/init';
import { templateList, templateShow } from '../../src/services/template';
import { makeDeps, VALID_DECK } from '../../src/testing/deps';
import { memoryFs, textOf } from '../../src/testing/memory-fs';

const base = { dir: 'proj', eject: false, force: false, templatesDir: 'templates' };

describe('template folders that ship with the package', () => {
  const pack = memoryFs({
    'tour/template.pnyx':
      'pnyx: template\nv: 1\nname: tour\ntitle: Tour\ndeck: deck.md\nvariables: []\n',
    'tour/deck.md': VALID_DECK,
    'tour/scripts/engine.js': 'export {};\n',
  });

  it('lists them as built-in and shows their extra files', async () => {
    const { deps } = makeDeps({}, { packageTemplates: pack });
    const list = await templateList(deps, 'templates');
    expect(list.find((t) => t.name === 'tour')?.origin).toBe('builtin');
    const shown = await templateShow(deps, 'templates', 'tour');
    expect(shown.ok && shown.value.files).toEqual(['scripts/engine.js']);
  });

  it('copies the extra files beside the deck when a project starts from one', async () => {
    const { deps, fs } = makeDeps({}, { packageTemplates: pack });
    const r = await initService(deps, { ...base, template: 'tour' });
    expect(r.ok).toBe(true);
    expect(textOf(fs, 'proj/scripts/engine.js')).toBe('export {};\n');
  });

  it('lets a project template of the same name win', async () => {
    const own = {
      'templates/tour/template.pnyx':
        'pnyx: template\nv: 1\nname: tour\ntitle: Mine\ndeck: deck.md\nvariables: []\n',
      'templates/tour/deck.md': VALID_DECK,
    };
    const { deps } = makeDeps(own, { packageTemplates: pack });
    const list = await templateList(deps, 'templates');
    expect(list.find((t) => t.name === 'tour')?.title).toBe('Mine');
  });
});

const packDir = path.resolve(import.meta.dirname, '../../builtin-templates');
const files = (dir: string): string[] =>
  readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((f) => statSync(path.join(dir, f)).isFile())
    .map((f) => f.replaceAll('\\', '/'))
    .sort();

describe('the world-journey template', () => {
  const dir = path.join(packDir, 'world-journey');

  it('is found in the package folder, with a deck that needs the trust level custom', async () => {
    const { deps } = makeDeps({}, { packageTemplates: createNodeFs(packDir) });
    const shown = await templateShow(deps, 'templates', 'world-journey');
    expect(shown.ok && shown.value.origin).toBe('builtin');
    const deck = parseDeck(
      readFileSync(path.join(dir, 'deck.md'), 'utf8').replace('{{title}}', 'T'),
    );
    expect(deck.ok && deck.value.deck.meta.trust).toBe('custom');
  });

  it('creates a project with the engine, the scene data and the theme pack', async () => {
    const { deps, fs } = makeDeps({}, { packageTemplates: createNodeFs(packDir) });
    const r = await initService(deps, { ...base, template: 'world-journey', title: 'My journey' });
    expect(r.ok).toBe(true);
    const written = [...fs.files.keys()].map((f) => f.replace(/^proj\//, ''));
    for (const f of files(dir).filter((x) => x !== 'template.pnyx' && x !== 'deck.md'))
      expect(written, f).toContain(f);
    expect(textOf(fs, 'proj/deck.md')).toContain('My journey');
    expect(textOf(fs, 'proj/deck.md')).toContain('trust: custom');
  });

  it('keeps every stop layout it uses in the theme pack', () => {
    const deck = readFileSync(path.join(dir, 'deck.md'), 'utf8');
    const used = new Set([...deck.matchAll(/^layout: (\S+)$/gm)].map((m) => m[1]));
    expect(used.size).toBeGreaterThan(3);
    for (const name of used)
      expect(files(dir), name).toContain(`themes/journey/layouts/${name}/layout.html`);
  });
});
