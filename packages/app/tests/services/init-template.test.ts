import { parseDeck } from '@pnyx/core';
import { describe, expect, it } from 'vitest';
import { initService } from '../../src/services/init';
import {
  templateApply,
  templateList,
  templateSave,
  templateShow,
} from '../../src/services/template';
import { makeDeps, VALID_DECK } from '../../src/testing/deps';
import { textOf } from '../../src/testing/memory-fs';

const base = { dir: 'proj', eject: false, force: false, templatesDir: 'templates' };

describe('initService', () => {
  it('scaffolds a valid project', async () => {
    const { deps, fs } = makeDeps({});
    const r = await initService(deps, { ...base, title: 'My Talk', theme: 'clean-light' });
    expect(r.ok).toBe(true);
    for (const f of ['deck.md', 'pnyx.config.yaml', 'AGENTS.md', '.gitignore', 'assets/.gitkeep'])
      expect(fs.files.has(`proj/${f}`)).toBe(true);
    const deck = parseDeck(textOf(fs, 'proj/deck.md') ?? '');
    expect(deck.ok && deck.value.deck.meta.title).toBe('My Talk');
    expect(deck.ok && deck.value.deck.meta.theme).toBe('clean-light');
    expect(textOf(fs, 'proj/AGENTS.md')).toContain('`title`');
  });

  it('does not overwrite without force', async () => {
    const { deps } = makeDeps({ 'proj/deck.md': 'x' });
    const r = await initService(deps, base);
    expect(!r.ok && r.error[0]?.code).toBe('E_FS_EXISTS');
    expect((await initService(deps, { ...base, force: true })).ok).toBe(true);
  });

  it('ejects a built-in theme to theme.pnyx', async () => {
    const { deps, fs } = makeDeps({});
    await initService(deps, { ...base, theme: 'mono-bw', eject: true });
    expect(fs.files.has('proj/theme.pnyx')).toBe(true);
    expect(textOf(fs, 'proj/deck.md')).toContain('theme: theme.pnyx');
  });

  it('rejects unknown theme and template', async () => {
    const { deps } = makeDeps({});
    const a = await initService(deps, { ...base, theme: 'nope' });
    const b = await initService(deps, { ...base, template: 'nope' });
    expect(!a.ok && a.error[0]?.code).toBe('E_CLI_THEME_NOT_FOUND');
    expect(!b.ok && b.error[0]?.code).toBe('E_CLI_TEMPLATE_NOT_FOUND');
  });
});

describe('templates', () => {
  it('lists built-in templates and shows one', async () => {
    const { deps } = makeDeps({});
    const list = await templateList(deps, 'templates');
    expect(list.map((t) => t.name)).toEqual(['blank', 'empty', 'talk']);
    const shown = await templateShow(deps, 'templates', 'talk');
    expect(shown.ok && shown.value.template.variables.map((v) => v.key)).toEqual(['title']);
  });

  it('saves a deck as a project template and applies it with variables', async () => {
    const deck = VALID_DECK.replaceAll('title: Test deck', 'title: "{{title}}"');
    const { deps, fs } = makeDeps({ 'deck.md': deck });
    const saved = await templateSave(deps, {
      name: 'pitch',
      deck: 'deck.md',
      user: false,
      variables: ['title=Deck title'],
      templatesDir: 'templates',
      force: false,
    });
    expect(saved.ok).toBe(true);
    expect(fs.files.has('templates/pitch/template.pnyx')).toBe(true);
    expect((await templateList(deps, 'templates')).find((t) => t.name === 'pitch')?.origin).toBe(
      'project',
    );
    const applied = await templateApply(deps, {
      name: 'pitch',
      dir: 'new',
      values: { title: 'Q1 review' },
      templatesDir: 'templates',
      force: false,
    });
    expect(applied.ok).toBe(true);
    expect(textOf(fs, 'new/deck.md')).toContain('Q1 review');
    const unknown = await templateApply(deps, {
      name: 'pitch',
      dir: 'x',
      values: { nope: 'a' },
      templatesDir: 'templates',
      force: false,
    });
    expect(!unknown.ok && unknown.error[0]?.code).toBe('E_TEMPLATE_VAR_UNKNOWN');
  });

  it('rejects an invalid template name', async () => {
    const { deps } = makeDeps();
    const r = await templateSave(deps, {
      name: '../x',
      deck: 'deck.md',
      user: false,
      variables: [],
      templatesDir: 'templates',
      force: false,
    });
    expect(!r.ok && r.error[0]?.code).toBe('E_CLI_NAME_INVALID');
  });
});

describe('AGENTS.md of a new project', () => {
  it('is the template of the skill with the title, the slide types and the limits filled in', async () => {
    const { readFileSync } = await import('node:fs');
    const template = readFileSync(
      new URL('../../../../skills/pnyx/reference/agents-template.md', import.meta.url),
      'utf8',
    );
    const { agentsMarkdown } = await import('../../src/templates/agents-md');
    expect(agentsMarkdown('{title}')).toBe(template);
  });
});
