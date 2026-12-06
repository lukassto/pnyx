import { parsePnyxFile, serializePnyxFile } from '@pnyx/core';
import { BUILTIN_THEMES } from '@pnyx/render';
import { describe, expect, it } from 'vitest';
import { doctorService } from '../../src/services/doctor';
import { layoutList, scaffoldService } from '../../src/services/extensions';
import { templateList, templateSave, templateShow } from '../../src/services/template';
import { themeApply, themeList, themeNew, themeShow } from '../../src/services/theme';
import { resolveThemeFile } from '../../src/services/theme-path';
import { makeDeps, VALID_DECK } from '../../src/testing/deps';
import { memoryFs, textOf } from '../../src/testing/memory-fs';

const THEME = serializePnyxFile('theme', BUILTIN_THEMES['clean-light']);
const themeText = THEME.ok ? THEME.value : '';
const bareText = themeText.replace(/^pnyx: theme\nv: 1\n/, '');

describe('theme files', () => {
  it('writes and reads the header', () => {
    expect(themeText.startsWith('pnyx: theme\nv: 1\nname: clean-light\n')).toBe(true);
    expect(bareText.startsWith('name: clean-light\n')).toBe(true);
  });

  it('finds a theme by the file, <name>.pnyx, then the folder', async () => {
    const fs = memoryFs({
      'a.pnyx': themeText,
      'b/theme.pnyx': themeText,
      'old.yaml': bareText,
    });
    expect(await resolveThemeFile(fs, '.', 'a.pnyx')).toBe('a.pnyx');
    expect(await resolveThemeFile(fs, '.', 'a')).toBe('a.pnyx');
    expect(await resolveThemeFile(fs, '.', 'b')).toBe('b/theme.pnyx');
    expect(await resolveThemeFile(fs, '.', 'old')).toBeUndefined();
    expect(await resolveThemeFile(fs, '.', 'old.yaml')).toBeUndefined();
    expect(await resolveThemeFile(fs, '.', 'none')).toBeUndefined();
  });

  it('lists, shows and applies themes by name, with the path in the deck', async () => {
    const { deps, fs } = makeDeps({
      'deck.md': VALID_DECK,
      'themes/mine/theme.pnyx': themeText,
      'themes/flat.pnyx': themeText,
      'themes/old/theme.yaml': bareText,
    });
    const names = (await themeList(deps)).map((t) => t.name);
    expect(names).toEqual(expect.arrayContaining(['themes/flat.pnyx', 'themes/mine/theme.pnyx']));
    expect(names).not.toContain('themes/old/theme.yaml');
    expect((await themeShow(deps, 'themes/mine')).ok).toBe(true);
    const applied = await themeApply(deps, { name: 'themes/mine', deck: 'deck.md' });
    expect(applied.ok && applied.value.theme).toBe('themes/mine/theme.pnyx');
    expect(textOf(fs, 'deck.md')).toContain('theme: themes/mine/theme.pnyx');
    expect((await themeApply(deps, { name: 'nothing', deck: 'deck.md' })).ok).toBe(false);
  });

  it('refuses a header of another kind with the kind named', async () => {
    const { deps } = makeDeps({ 'x.pnyx': 'pnyx: layout\nv: 1\nname: x\nfields: {}\n' });
    const r = await themeShow(deps, 'x.pnyx');
    expect(!r.ok && r.error[0]?.code).toBe('E_FILE_KIND_MISMATCH');
    const bare = makeDeps({ 'y.pnyx': bareText });
    const missing = await themeShow(bare.deps, 'y.pnyx');
    expect(!missing.ok && missing.error[0]?.code).toBe('E_FILE_HEADER_EXPECTED');
  });

  it('creates a theme file with the header', async () => {
    const { deps, fs } = makeDeps();
    await themeNew(deps, { name: 'brand', from: 'clean-light', dir: '.', force: false });
    const text = textOf(fs, 'themes/brand/theme.pnyx') ?? '';
    expect(text.startsWith('pnyx: theme\nv: 1\nname: brand\n')).toBe(true);
    expect(parsePnyxFile(text, 'theme').ok).toBe(true);
  });
});

describe('layout and template files', () => {
  it('scaffolds layout.pnyx with the header and lists its fields', async () => {
    const { deps, fs } = makeDeps();
    await scaffoldService(deps, { kind: 'layout', name: 'big', dir: '.', force: false });
    const text = textOf(fs, 'layouts/big/layout.pnyx') ?? '';
    expect(parsePnyxFile(text, 'layout').ok).toBe(true);
    expect((await layoutList(deps, '.')).find((l) => l.type === 'big')?.fields).toEqual([
      'heading',
      'text',
    ]);
  });

  it('reports a broken layout and ignores a folder with the old layout.yaml name', async () => {
    const { deps } = makeDeps({
      'layouts/old/layout.yaml': 'name: old\nfields:\n  a:\n    type: text\n',
      'layouts/bad/layout.pnyx': 'pnyx: theme\nv: 1\n',
    });
    const list = await layoutList(deps, '.');
    expect(list.find((l) => l.type === 'old')?.fields).toEqual([]);
    expect(list.find((l) => l.type === 'bad')?.invalid).toContain('layout');
  });

  it('saves template.pnyx and lists it with the others', async () => {
    const { deps, fs } = makeDeps({
      'deck.md': VALID_DECK,
      'templates/old/template.pnyx':
        'pnyx: template\nv: 1\nname: old\ntitle: Old\ndeck: deck.md\nvariables: []\n',
      'templates/old/deck.md': VALID_DECK,
    });
    const saved = await templateSave(deps, {
      name: 'mine',
      deck: 'deck.md',
      user: false,
      variables: [],
      templatesDir: 'templates',
      force: false,
    });
    expect(saved.ok).toBe(true);
    expect(textOf(fs, 'templates/mine/template.pnyx')).toMatch(
      /^pnyx: template\nv: 1\nname: mine\n/,
    );
    expect(fs.files.has('templates/mine/template.yaml')).toBe(false);
    expect((await templateList(deps, 'templates')).map((t) => t.name)).toEqual(
      expect.arrayContaining(['old', 'mine']),
    );
    expect((await templateShow(deps, 'templates', 'old')).ok).toBe(true);
  });
});

describe('doctor and schema', () => {
  it('checks for mermaid as an optional part', async () => {
    const made = makeDeps({});
    const r = await doctorService({
      ctx: {
        deps: made.deps,
        version: '1.0.0',
        configFile: undefined,
        files: [],
        watermark: true,
        lan: false,
        output: 'dist',
      },
      timing: false,
    });
    expect(r.ok && r.value.checks.find((c) => c.id === 'mermaid')?.status).toBe('warn');
  });
});
