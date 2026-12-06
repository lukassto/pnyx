import { describe, expect, it } from 'vitest';
import { themeApply, themeList, themeNew, themeShow } from '../../src/services/theme';
import { failingWrites } from '../../src/testing/failing-fs';
import { makeDeps, VALID_DECK } from '../../src/testing/deps';
import { memoryFs, textOf } from '../../src/testing/memory-fs';

const code = (r: { ok: boolean; error?: readonly { code: string }[] }) =>
  r.ok ? undefined : r.error?.[0]?.code;

describe('themeNew', () => {
  it('writes the pack with an empty stylesheet beside it', async () => {
    const { deps, fs } = makeDeps({});
    const r = await themeNew(deps, { name: 'mine', from: 'cyan-mint', dir: '.', force: false });
    expect(r.ok && r.value.file).toBe('themes/mine/theme.pnyx');
    expect(textOf(fs, 'themes/mine/theme.pnyx')).toMatch(/^pnyx: theme/m);
    expect(textOf(fs, 'themes/mine/custom.css')).toContain('trust: extended');
  });
  it('refuses a bad name, an unknown base theme and an existing pack', async () => {
    const { deps } = makeDeps({ 'themes/mine/theme.pnyx': '{}' });
    expect(
      code(await themeNew(deps, { name: 'Bad Name', from: 'cyan-mint', dir: '.', force: false })),
    ).toBe('E_CLI_NAME_INVALID');
    expect(code(await themeNew(deps, { name: 'mine', from: 'nope', dir: '.', force: false }))).toBe(
      'E_CLI_THEME_NOT_FOUND',
    );
    expect(
      code(await themeNew(deps, { name: 'mine', from: 'cyan-mint', dir: '.', force: false })),
    ).toBe('E_FS_EXISTS');
  });
  it('overwrites an existing pack with force', async () => {
    const { deps, fs } = makeDeps({ 'themes/mine/theme.pnyx': 'old' });
    const r = await themeNew(deps, { name: 'mine', from: 'clean-light', dir: '.', force: true });
    expect(r.ok).toBe(true);
    expect(textOf(fs, 'themes/mine/theme.pnyx')).not.toBe('old');
  });
  it('passes on a write error of the theme file and of the stylesheet', async () => {
    const base = memoryFs({});
    const themeFail = makeDeps({}, { fs: failingWrites(base, (p) => p.endsWith('theme.pnyx')) });
    expect(
      code(
        await themeNew(themeFail.deps, { name: 'mine', from: 'cyan-mint', dir: '.', force: false }),
      ),
    ).toBe('E_FS_OUTSIDE_ROOT');
    const cssFail = makeDeps(
      {},
      { fs: failingWrites(memoryFs({}), (p) => p.endsWith('custom.css')) },
    );
    expect(
      code(
        await themeNew(cssFail.deps, { name: 'mine', from: 'cyan-mint', dir: '.', force: false }),
      ),
    ).toBe('E_FS_OUTSIDE_ROOT');
  });
});

describe('themeApply', () => {
  const NEW = { name: 'warm-editorial', deck: undefined };
  it('sets the theme and reports the previous one', async () => {
    const { deps, fs } = makeDeps();
    const r = await themeApply(deps, NEW);
    expect(r.ok && r.value).toMatchObject({ file: 'deck.md', theme: 'warm-editorial' });
    expect(textOf(fs, 'deck.md')).toContain('theme: warm-editorial');
  });
  it('fails for a missing deck, an unknown theme and a deck that does not parse', async () => {
    expect(code(await themeApply(makeDeps({}).deps, NEW))).toBe('E_FS_NOT_FOUND');
    expect(code(await themeApply(makeDeps().deps, { name: 'nope', deck: undefined }))).toBe(
      'E_CLI_THEME_NOT_FOUND',
    );
    const broken = makeDeps({ 'deck.md': '---\ntitle: [\n---\n' });
    expect((await themeApply(broken.deps, NEW)).ok).toBe(false);
  });
  it('reports a project theme file that cannot be read', async () => {
    const { deps } = makeDeps({ 'deck.md': VALID_DECK, 'mine.pnyx': 'not json' });
    const r = await themeApply(deps, { name: 'mine.pnyx', deck: undefined });
    expect(r.ok).toBe(false);
  });
  it('passes on a write error and leaves the deck as it was', async () => {
    const fs = failingWrites(memoryFs({ 'deck.md': VALID_DECK }), (p) => p === 'deck.md');
    const { deps } = makeDeps({}, { fs });
    expect(code(await themeApply(deps, NEW))).toBe('E_FS_OUTSIDE_ROOT');
    expect(textOf(fs, 'deck.md')).toBe(VALID_DECK);
  });
});

describe('themeShow and themeList', () => {
  it('shows a built-in theme with its contrast table and fails for an unknown one', async () => {
    const { deps } = makeDeps({});
    const r = await themeShow(deps, 'cyan-mint');
    expect(r.ok && r.value.contrast.length).toBeGreaterThan(0);
    expect(code(await themeShow(deps, 'nope'))).toBe('E_CLI_THEME_NOT_FOUND');
  });
  it('fails for a project theme file that is broken', async () => {
    const { deps } = makeDeps({ 'bad.pnyx': 'nope' });
    expect((await themeShow(deps, 'bad.pnyx')).ok).toBe(false);
  });
  it('lists built-in themes first and then valid project themes, skipping broken ones', async () => {
    const { deps } = makeDeps({});
    await themeNew(deps, { name: 'mine', from: 'cyan-mint', dir: '.', force: false });
    const withBroken = makeDeps({ 'themes/broken/theme.pnyx': 'nope' });
    const list = await themeList(deps);
    expect(list[0]?.source).toBe('builtin');
    expect(list.at(-1)).toMatchObject({
      name: 'themes/mine/theme.pnyx',
      source: 'project',
      label: 'mine',
    });
    const skipped = await themeList(withBroken.deps);
    expect(skipped.every((t) => t.source === 'builtin')).toBe(true);
  });
});
