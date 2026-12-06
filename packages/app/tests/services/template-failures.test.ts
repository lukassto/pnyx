import { describe, expect, it } from 'vitest';
import { templateApply, templateSave } from '../../src/services/template';
import { themeNew } from '../../src/services/theme';
import { failingWrites } from '../../src/testing/failing-fs';
import { makeDeps, VALID_DECK } from '../../src/testing/deps';
import { memoryFs, textOf } from '../../src/testing/memory-fs';

const DECK = VALID_DECK.replaceAll('title: Test deck', 'title: "{{title}}"');
const save = (over = {}) => ({
  name: 'pitch',
  deck: 'deck.md',
  user: false,
  variables: ['title=Deck title'],
  templatesDir: 'templates',
  force: false,
  ...over,
});
const apply = (over = {}) => ({
  name: 'pitch',
  dir: 'new',
  values: { title: 'Q1' },
  templatesDir: 'templates',
  force: false,
  ...over,
});
const code = (r: { ok: boolean; error?: readonly { code: string }[] }) =>
  r.ok ? undefined : r.error?.[0]?.code;

describe('templateSave', () => {
  it('stores title, description and a variable label that contains an equals sign', async () => {
    const { deps, fs } = makeDeps({ 'deck.md': DECK });
    const r = await templateSave(
      deps,
      save({ title: 'Pitch', description: 'For pitches', variables: ['title=A=B', 'plain'] }),
    );
    expect(r.ok).toBe(true);
    const manifest = textOf(fs, 'templates/pitch/template.pnyx');
    expect(manifest).toContain('For pitches');
    expect(manifest).toContain('A=B');
    expect(manifest).toContain('key: plain');
  });
  it('keeps a built-in theme as a reference and copies a project theme with the deck', async () => {
    const builtin = makeDeps({
      'deck.md': DECK.replace('lang: en', 'lang: en\ntheme: clean-light'),
    });
    await templateSave(builtin.deps, save());
    expect(textOf(builtin.fs, 'templates/pitch/template.pnyx')).toContain('theme: clean-light');
    expect(builtin.fs.files.has('templates/pitch/theme.pnyx')).toBe(false);
  });
  it('fails when the deck is missing, the folder has a template already, or the theme is broken', async () => {
    expect(code(await templateSave(makeDeps({}).deps, save()))).toBe('E_FS_NOT_FOUND');
    const taken = makeDeps({ 'deck.md': DECK, 'templates/pitch/template.pnyx': '{}' });
    expect(code(await templateSave(taken.deps, save()))).toBe('E_FS_EXISTS');
    expect((await templateSave(taken.deps, save({ force: true }))).ok).toBe(true);
    const broken = makeDeps({
      'deck.md': DECK.replace('lang: en', 'lang: en\ntheme: mine.pnyx'),
      'mine.pnyx': 'nope',
    });
    expect((await templateSave(broken.deps, save())).ok).toBe(false);
  });
  it('needs a user store for --user', async () => {
    const { deps } = makeDeps({ 'deck.md': DECK });
    expect(code(await templateSave(deps, save({ user: true })))).toBe('E_FS_NOT_FOUND');
  });
  it('passes on a write error of the manifest and of the deck', async () => {
    for (const name of ['template.pnyx', 'deck.md']) {
      const fs = failingWrites(memoryFs({ 'deck.md': DECK }), (p) => p.endsWith(`pitch/${name}`));
      const { deps } = makeDeps({}, { fs });
      expect(code(await templateSave(deps, save())), name).toBe('E_FS_OUTSIDE_ROOT');
    }
  });
});

describe('templateApply', () => {
  it('fails for an unknown template', async () => {
    expect(code(await templateApply(makeDeps({}).deps, apply({ name: 'ghost' })))).toBeDefined();
  });
  it('refuses to overwrite a deck unless forced', async () => {
    const made = makeDeps({ 'deck.md': DECK, 'new/deck.md': 'mine' });
    await templateSave(made.deps, save());
    expect(code(await templateApply(made.deps, apply()))).toBe('E_FS_EXISTS');
    expect(textOf(made.fs, 'new/deck.md')).toBe('mine');
    expect((await templateApply(made.deps, apply({ force: true }))).ok).toBe(true);
    expect(textOf(made.fs, 'new/deck.md')).toContain('Q1');
  });
  it('copies the theme file of the template and keeps an existing one unless forced', async () => {
    const made = makeDeps({});
    await themeNew(made.deps, { name: 'mine', from: 'cyan-mint', dir: '.', force: false });
    const themeRef = 'themes/mine/theme.pnyx';
    await made.fs.writeText('deck.md', DECK.replace('lang: en', `lang: en\ntheme: ${themeRef}`));
    const saved = await templateSave(made.deps, save());
    expect(saved.ok && saved.value.files.map((f) => f.path)).toContain(
      `templates/pitch/${themeRef}`,
    );
    const first = await templateApply(made.deps, apply());
    expect(first.ok && first.value.files.map((f) => f.path)).toEqual([
      'new/deck.md',
      `new/${themeRef}`,
    ]);
    await made.fs.writeText(`new/${themeRef}`, 'edited');
    const again = await templateApply(
      made.deps,
      apply({ force: false, dir: 'new', name: 'pitch' }),
    );
    expect(code(again)).toBe('E_FS_EXISTS');
    await made.fs.remove('new/deck.md');
    const kept = await templateApply(made.deps, apply());
    expect(kept.ok && kept.value.files.map((f) => f.path)).toEqual(['new/deck.md']);
    expect(textOf(made.fs, `new/${themeRef}`)).toBe('edited');
    const forced = await templateApply(made.deps, apply({ force: true }));
    expect(forced.ok && forced.value.files.map((f) => f.path)).toContain(`new/${themeRef}`);
    expect(textOf(made.fs, `new/${themeRef}`)).not.toBe('edited');
  });
  it('passes on a write error of the deck', async () => {
    const base = makeDeps({ 'deck.md': DECK });
    await templateSave(base.deps, save());
    const fs = failingWrites(base.fs, (p) => p === 'new/deck.md');
    const { deps } = makeDeps({}, { fs });
    expect(code(await templateApply(deps, apply()))).toBe('E_FS_OUTSIDE_ROOT');
  });
});
