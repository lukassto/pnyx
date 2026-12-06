import { ok } from '@pnyx/core';
import { finding, report } from '../../src/testing/lint-report';
import { describe, expect, it } from 'vitest';
import { failWith } from '../../src/errors';
import { copyFiles } from '../../src/services/fs-util';
import { lintService } from '../../src/services/lint';
import { readPageData } from '../../src/services/page-data';
import { loadAssets, locateDeck } from '../../src/services/deck';
import {
  templateApply,
  templateList,
  templateSave,
  templateShow,
} from '../../src/services/template';
import { loadTheme, readThemeFile } from '../../src/services/theme-load';
import { validateService } from '../../src/services/validate';
import { makeDeps, VALID_DECK } from '../../src/testing/deps';
import { memoryFs } from '../../src/testing/memory-fs';

const lintReq = { deck: 'deck.md', output: 'dist' };

describe('themes from files', () => {
  it('loads a project theme file and prefers the override over the deck', async () => {
    const created = makeDeps({ 'deck.md': VALID_DECK });
    const { themeNew } = await import('../../src/services/theme');
    await themeNew(created.deps, { name: 'brand', from: 'mono-bw', dir: '.', force: false });
    const r = await loadTheme(created.deps, {
      override: 'themes/brand/theme.pnyx',
      fromDeck: 'clean-light',
      dir: '.',
    });
    expect(r.ok && r.value.theme.name).toBe('brand');
    const byDeck = await loadTheme(created.deps, { fromDeck: 'clean-light', dir: '.' });
    expect(byDeck.ok && byDeck.value.theme.name).toBe('clean-light');
    const fallback = await loadTheme(created.deps, { dir: '.' });
    expect(fallback.ok && fallback.value.theme.name).toBe('cyan-mint');
  });
  it('reports unknown names, broken YAML and schema errors', async () => {
    const { deps } = makeDeps({
      'bad.pnyx': 'pnyx: theme\nv: 1\na: [',
      'wrong.pnyx': 'pnyx: theme\nv: 1\nname: x\n',
    });
    const unknown = await loadTheme(deps, { override: 'nope', dir: '.' });
    expect(!unknown.ok && unknown.error[0]?.code).toBe('E_CLI_THEME_NOT_FOUND');
    const broken = await readThemeFile(deps.fs, 'bad.pnyx');
    expect(!broken.ok && broken.error[0]?.code).toBe('E_FILE_NOT_YAML');
    const schema = await readThemeFile(deps.fs, 'wrong.pnyx');
    expect(!schema.ok && schema.error[0]?.code).toBe('E_FILE_PAYLOAD_INVALID');
  });
  it('validate reports an invalid theme file', async () => {
    const { deps } = makeDeps({
      'deck.md': VALID_DECK.replace('lang: en', 'lang: en\ntheme: wrong.pnyx'),
      'wrong.pnyx': 'pnyx: theme\nv: 1\nname: x\n',
    });
    const r = await validateService(deps, { deck: 'deck.md', strict: false });
    expect(r.ok).toBe(false);
  });
});

describe('templates with stores', () => {
  const user = memoryFs({
    'club/template.pnyx':
      'pnyx: template\nv: 1\nname: club\ntitle: Club\ndeck: deck.md\nvariables: []\n',
    'club/deck.md': VALID_DECK,
    'club/assets/logo.txt': 'logo',
    'broken/template.pnyx': 'name: [\n',
  });
  it('lists user templates, skips broken ones and applies extra files', async () => {
    const { deps, fs } = makeDeps({}, { userTemplates: user });
    const list = await templateList(deps, 'templates');
    expect(list.find((t) => t.name === 'club')?.origin).toBe('user');
    expect(list.some((t) => t.name === 'broken')).toBe(false);
    const applied = await templateApply(deps, {
      name: 'club',
      dir: 'out',
      values: {},
      templatesDir: 'templates',
      force: false,
    });
    expect(applied.ok && applied.value.files.map((f) => f.path)).toEqual([
      'out/deck.md',
      'out/assets/logo.txt',
    ]);
    expect(fs.files.has('out/assets/logo.txt')).toBe(true);
    const again = await templateApply(deps, {
      name: 'club',
      dir: 'out',
      values: {},
      templatesDir: 'templates',
      force: false,
    });
    expect(!again.ok && again.error[0]?.code).toBe('E_FS_EXISTS');
    expect(
      (
        await templateApply(deps, {
          name: 'club',
          dir: 'out',
          values: {},
          templatesDir: 'templates',
          force: true,
        })
      ).ok,
    ).toBe(true);
  });
  it('shows a user template and rejects an invalid name', async () => {
    const { deps } = makeDeps({}, { userTemplates: user });
    const shown = await templateShow(deps, 'templates', 'club');
    expect(shown.ok && shown.value.files).toEqual(['assets/logo.txt']);
    expect(shown.ok && (await shown.value.read('assets/logo.txt')).ok).toBe(true);
    const bad = await templateShow(deps, 'templates', 'Bad');
    expect(!bad.ok && bad.error[0]?.code).toBe('E_CLI_NAME_INVALID');
    const broken = await templateShow(deps, 'templates', 'broken');
    expect(broken.ok).toBe(false);
  });
  it('saves to the user folder with a theme file and refuses to overwrite', async () => {
    const empty = memoryFs({}, '/home/pnyx');
    const deck = VALID_DECK.replace('lang: en', 'lang: en\ntheme: brand.pnyx');
    const { deps } = makeDeps({ 'deck.md': deck }, { userTemplates: empty });
    const { themeNew } = await import('../../src/services/theme');
    await themeNew(deps, { name: 'brand', from: 'mono-bw', dir: '.', force: false });
    await deps.fs.writeText(
      'brand.pnyx',
      (await deps.fs.readText('themes/brand/theme.pnyx')).ok
        ? ((await deps.fs.readText('themes/brand/theme.pnyx')) as { value: string }).value
        : '',
    );
    const input = {
      name: 'mine',
      deck: 'deck.md',
      user: true,
      variables: [],
      templatesDir: 'templates',
      force: false,
    };
    const saved = await templateSave(deps, input);
    expect(saved.ok).toBe(true);
    expect(empty.files.has('mine/brand.pnyx')).toBe(true);
    const again = await templateSave(deps, input);
    expect(!again.ok && again.error[0]?.code).toBe('E_FS_EXISTS');
    const noHome = makeDeps({ 'deck.md': VALID_DECK });
    const missing = await templateSave(noHome.deps, input);
    expect(missing.ok).toBe(false);
  });
});

describe('deck loading', () => {
  it('locates decks from folders, files and odd spellings', async () => {
    const fs = memoryFs({ 'talk/deck.md': 'x', 'other.md': 'y' });
    expect(await locateDeck(fs, 'talk/')).toEqual({ file: 'talk/deck.md', dir: 'talk' });
    expect(await locateDeck(fs, 'talk\\')).toEqual({ file: 'talk/deck.md', dir: 'talk' });
    expect(await locateDeck(fs, 'other.md')).toEqual({ file: 'other.md', dir: '.' });
    expect(await locateDeck(fs, undefined, 'x/y.md')).toEqual({ file: 'x/y.md', dir: 'x' });
    expect(await locateDeck(fs, 'nowhere')).toEqual({ file: 'nowhere', dir: '.' });
  });
  it('passes other read errors through instead of calling them missing', async () => {
    const fs = memoryFs({});
    const r = await loadAssets(fs, '..', ['a.png']);
    expect(!r.ok && r.error[0]?.code).toBe('E_FS_OUTSIDE_ROOT');
  });
  it('copies files and keeps existing targets unless asked', async () => {
    const from = memoryFs({ 'a.txt': '1', 'b.txt': '2' });
    const to = memoryFs({ 'b.txt': 'old' });
    const kept = await copyFiles(
      from,
      to,
      [
        { from: 'a.txt', to: 'a.txt' },
        { from: 'b.txt', to: 'b.txt' },
      ],
      false,
    );
    expect(kept).toEqual({ ok: true, value: [{ path: 'a.txt', bytes: 1 }] });
    const over = await copyFiles(from, to, [{ from: 'b.txt', to: 'b.txt' }], true);
    expect(over.ok && over.value.map((f) => f.path)).toEqual(['b.txt']);
    const missing = await copyFiles(from, to, [{ from: 'zzz', to: 'zzz' }], true);
    expect(missing.ok).toBe(false);
  });
});

describe('lint service and page data', () => {
  it('passes real lint failures through and softens missing packages', async () => {
    const hard = {
      run: () => Promise.resolve(failWith('E_CLI_EXPORT_FAILED', { detail: 'boom' })),
    };
    const a = await lintService(makeDeps(undefined, { lint: hard }).deps, lintReq);
    expect(!a.ok && a.error.at(-1)?.code).toBe('E_CLI_EXPORT_FAILED');
    const errors = {
      run: () => Promise.resolve(ok(report(finding('error')))),
    };
    const b = await lintService(makeDeps(undefined, { lint: errors }).deps, lintReq);
    expect(b.ok).toBe(false);
    const soft = await lintService(makeDeps().deps, lintReq);
    expect(soft.ok && soft.value.browserLint).toBe(false);
  });
  it('fails on a page without data', () => {
    const r = readPageData('<html></html>');
    expect(!r.ok && r.error[0]?.code).toBe('E_CLI_EXPORT_FAILED');
    const bad = readPageData('<script type="application/json" id="pnx-data">{</script>');
    expect(bad.ok).toBe(false);
    const sparse = readPageData(
      '<script type="application/json" id="pnx-data">{"slides":[{}]}</script>',
    );
    expect(sparse.ok && sparse.value.slides[0]).toMatchObject({ id: '', steps: 0 });
  });
});
