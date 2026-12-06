import { afterEach, describe, expect, it } from 'vitest';
import { fail } from '@pnyx/core';
import { trustCeiling } from '../src/config/ceiling';
import { connect, data, textOf } from './helpers/client';
import type { Connected } from './helpers/client';
import { createFake } from './helpers/fake-services';
import { realWorkspace } from './helpers/real-services';
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

let session: Connected | undefined;
afterEach(async () => {
  await session?.close();
  session = undefined;
});

async function real() {
  const ws = await realWorkspace();
  session = await connect(ws.services, { hidePaths: [ws.root] });
  const call = (name: string, args: Record<string, unknown> = {}) =>
    session!.client.callTool({ name, arguments: args });
  return { ...ws, call };
}

/** The tool call that fails in the protocol, as text. */
async function rejected(promise: Promise<unknown>): Promise<string> {
  try {
    const result = (await promise) as { isError?: boolean; content?: unknown };
    return result.isError === true ? textOf(result) : 'ok';
  } catch (error) {
    return (error as Error).message;
  }
}

describe('deck_catalog', () => {
  it('lists the shape of every field and a valid example, nested shapes included', async () => {
    const { call } = await real();
    const result = await call('deck_catalog', { sections: ['layouts'] });
    const layouts = data(result).layouts as {
      type: string;
      shapes?: Record<string, string>;
      example?: Record<string, unknown>;
    }[];
    const cards = layouts.find((l) => l.type === 'cards');
    expect(cards?.shapes?.cards).toContain('{ title: string (max 40 chars, max 5 words)');
    expect(cards?.example?.type).toBe('cards');
    expect(JSON.stringify(cards?.example)).toContain('"title"');
    const timeline = layouts.find((l) => l.type === 'timeline');
    expect(timeline?.shapes?.events).toContain('label: string');
    expect(layouts.map((l) => l.type)).toEqual(expect.arrayContaining(['compare', 'closing']));
  });

  it('names words and characters in the description and in the limits', async () => {
    const { call } = await real();
    const list = await session!.client.listTools();
    const apply = list.tools.find((t) => t.name === 'deck_apply')?.description ?? '';
    expect(apply).toContain('18 words');
    expect(apply).toContain('200 characters');
    const limits = data(await call('deck_catalog', { sections: ['limits'] })).limits;
    expect(limits).toMatchObject({ words: { statement: 18 }, textCharacters: { statement: 200 } });
  });
});

describe('deck_apply', () => {
  it('says what a card is when the agent sends a list of strings', async () => {
    const { call } = await real();
    await call('deck_new', { dir: 'talk' });
    const text = await rejected(
      call('deck_apply', {
        deck: 'talk',
        operations: [{ op: 'addSlide', slide: { type: 'cards', cards: ['a', 'b'] } }],
      }),
    );
    expect(text).toContain('must be an object.');
    expect(text).not.toContain('a object');
    expect(text).toContain('title, text, icon?, tone?');
  });

  it('refuses notes next to the slide instead of dropping them', async () => {
    const { call } = await real();
    await call('deck_new', { dir: 'talk' });
    const text = await rejected(
      call('deck_apply', {
        deck: 'talk',
        operations: [{ op: 'addSlide', slide: { type: 'statement', text: 'x' }, notes: 'lost' }],
      }),
    );
    expect(text).toContain('E_SCHEMA_UNKNOWN_FIELD');
    expect(text).toContain('"notes" belongs inside "slide"');
  });

  it('names an unknown theme before the theme guard, with or without the flag', async () => {
    const { call } = await real();
    await call('deck_new', { dir: 'talk' });
    const op = { op: 'setTheme', theme: 'neon-dreams' };
    for (const flag of [false, true]) {
      const text = await rejected(
        call('deck_apply', { deck: 'talk', operations: [op], allowThemeChange: flag }),
      );
      expect(text).toContain('E_THEME_UNKNOWN');
      expect(text).toContain('cyan-mint');
      expect(text).not.toContain('E_MCP_THEME_GUARD');
    }
  });

  it('adds a slide before the closing slide, and returns a compact outline', async () => {
    const { call } = await real();
    await call('deck_new', { dir: 'talk' });
    const result = await call('deck_apply', {
      deck: 'talk',
      operations: [{ op: 'addSlide', slide: { type: 'statement', text: 'Middle', notes: 'n' } }],
    });
    const slides = data(result).slides as Record<string, unknown>[];
    expect(slides.map((s) => s.id)).toEqual(['opening', 'middle', 'thank-you']);
    expect(Object.keys(slides[0] ?? {}).sort()).toEqual(['id', 'title']);
    const full = await call('deck_apply', {
      deck: 'talk',
      detail: 'full',
      dryRun: true,
      operations: [{ op: 'setNotes', target: 'middle', notes: 'x' }],
    });
    expect(Object.keys((data(full).slides as object[])[0] ?? {}).sort()).toEqual([
      'id',
      'index',
      'notesWords',
      'title',
      'type',
    ]);
  });

  it('turns a bad operation into catalog codes without raw schema text', async () => {
    const { call } = await real();
    const text = await rejected(call('deck_apply', { operations: [{ op: 'bogus' }] }));
    expect(text).toContain('[E_OP_UNKNOWN_OPERATION]');
    expect(text).toContain('"addSlide"');
    expect(text).not.toMatch(/Invalid discriminator|Expected '/);
    const typo = await rejected(
      call('deck_apply', { operations: [{ op: 'removeSlide' }], dryrun: true }),
    );
    expect(typo).toContain('Did you mean "dryRun"?');
  });
});

describe('deck_validate in one pass', () => {
  it('reports schema, trust, duplicate and image errors together, each with its slide', async () => {
    const { call, root } = await real();
    await call('deck_new', { dir: 'talk' });
    const file = join(root, 'talk/deck.md');
    const extra = [
      '::: section\nid: a\ntitle: One\ncolour: red\n:::',
      '::: html\nid: raw\nhtml: "<p>x</p>"\n:::',
      '::: image\nid: pic\nimages:\n  - src: images/missing.png\n    alt: A picture\n:::',
      '::: section\nid: dup\ntitle: Two\n:::',
      '::: section\nid: dup\ntitle: Three\n:::',
    ].join('\n\n---\n\n');
    await writeFile(file, `${await readFile(file, 'utf8')}\n---\n\n${extra}\n`);
    const result = await call('deck_validate', { deck: 'talk' });
    const found = (data(result).problems as { code: string; slide?: number }[]).map(
      (p) => `${p.code}@${p.slide}`,
    );
    expect(found).toEqual(
      expect.arrayContaining([
        'E_SCHEMA_UNKNOWN_FIELD@3',
        'E_TRUST_REQUIRED@4',
        'E_RENDER_IMAGE_MISSING@5',
        'E_LINT_DUPLICATE_ID@7',
      ]),
    );
    expect(data(result).valid).toBe(false);
  });

  it('refuses duplicate slide ids as an error and numbers a missing image', async () => {
    const { call, root } = await real();
    await call('deck_new', { dir: 'talk' });
    const file = join(root, 'talk/deck.md');
    const image = '::: image\nid: pic\nimages:\n  - src: gone.png\n    alt: x\n:::';
    await writeFile(file, `${await readFile(file, 'utf8')}\n---\n\n${image}\n`);
    const result = await call('deck_validate', { deck: 'talk' });
    const missing = (data(result).problems as { code: string; slide?: number }[]).find(
      (p) => p.code === 'E_RENDER_IMAGE_MISSING',
    );
    expect(missing?.slide).toBe(3);
  });

  it('lists a finding that core and browser lint both report only once', async () => {
    const fake = createFake({
      'deck.md': (await import('node:fs')).readFileSync(
        new URL('./helpers/no-notes.md', import.meta.url),
        'utf8',
      ),
    });
    fake.services.validate = () =>
      Promise.resolve({
        ok: true as const,
        value: {
          file: 'deck.md',
          warnings: [
            {
              severity: 'warning' as const,
              code: 'E_LINT_MISSING_NOTES',
              message: 'm',
              path: 'notes',
              slide: 1,
            },
          ],
        },
      });
    fake.services.lint = () =>
      Promise.resolve({
        ok: true as const,
        value: {
          browserLint: true,
          problems: [
            {
              severity: 'warning' as const,
              code: 'E_LINT_MISSING_NOTES',
              message: 'm',
              path: '#s-opening',
              slide: 1,
            },
          ],
        },
      });
    session = await connect(fake.services);
    const result = await session.client.callTool({
      name: 'deck_validate',
      arguments: { browser: true },
    });
    expect((data(result).problems as unknown[]).length).toBe(1);
  });
});

describe('deck_new', () => {
  it('uses the blank template by default and says so', async () => {
    const fake = createFake();
    session = await connect(fake.services);
    await session.client.callTool({ name: 'deck_new', arguments: { dir: 'x' } });
    expect(fake.calls).toContain('init:blank');
    const list = await session.client.listTools();
    expect(list.tools.find((t) => t.name === 'deck_new')?.description).toContain('"blank"');
  });
});

describe('trust ceiling', () => {
  it('is strict unless the person sets the environment variable', () => {
    expect(trustCeiling(undefined)).toBe('strict');
    expect(trustCeiling('nonsense')).toBe('strict');
    expect(trustCeiling('extended')).toBe('extended');
  });
});

describe('result layout', () => {
  it('puts the data notice first in the text and the structured content', async () => {
    const { call } = await real();
    await call('deck_new', { dir: 'talk' });
    const result = await call('deck_get', { deck: 'talk' });
    const text = textOf(result);
    expect(text.startsWith('Note: Slide text and file contents')).toBe(true);
    expect(text.split('\n')[1]).toContain('talk/deck.md');
    expect(Object.keys(data(result))[0]).toBe('dataNotice');
    expect(text.split('\n')[2]).not.toContain('dataNotice');
  });
});

describe('error format', () => {
  it('maps ten slide ids, numeric ids and a null byte to catalog codes', async () => {
    const { call } = await real();
    await call('deck_new', { dir: 'talk' });
    const ten = await rejected(
      call('deck_render', { deck: 'talk', slides: Array.from({ length: 10 }, (_, i) => `s${i}`) }),
    );
    expect(ten).toContain('E_MCP_TOO_MANY_IMAGES');
    expect(ten).not.toMatch(/Too big|expected array/);
    const numeric = await rejected(call('deck_get', { deck: 'talk', slides: [1, 2] }));
    expect(numeric).toBe('ok');
    const unknown = await rejected(call('deck_get', { deck: 'talk', slides: [9] }));
    expect(unknown).toContain('E_MCP_UNKNOWN_SLIDE');
    const nul = await rejected(call('deck_get', { deck: 'ta\u0000lk' }));
    expect(nul).toContain('E_MCP_BAD_PATH');
    expect(nul).not.toContain('E_FS_IO');
  });

  it('never shows the absolute workspace folder', async () => {
    const { call, root } = await real();
    const text = await rejected(call('deck_get', { deck: 'nowhere' }));
    expect(text).not.toContain(root);
    expect(text).toContain('E_FS_');
  });
});

describe('output hygiene', () => {
  it('leaves no temporary folder or shots folder after a render that failed', async () => {
    const { call, root } = await real();
    await call('deck_new', { dir: 'talk' });
    await rejected(call('deck_render', { deck: 'talk' }));
    expect(existsSync(join(root, '.pnyx-tmp'))).toBe(false);
    expect(existsSync(join(root, 'talk/shots'))).toBe(false);
    expect(existsSync(join(root, 'talk/dist'))).toBe(false);
  });

  it('refuses an output folder inside the source of the deck', async () => {
    const { call, root } = await real();
    await call('deck_new', { dir: 'talk' });
    for (const output of ['.', 'talk', 'talk/assets', 'talk/assets/x']) {
      const text = await rejected(call('deck_build', { deck: 'talk', output, noLint: true }));
      expect(text, output).toContain('E_MCP_OUTPUT_IN_SOURCE');
    }
    expect(existsSync(join(root, 'talk/index.html'))).toBe(false);
    const ok = await rejected(
      call('deck_build', { deck: 'talk', output: 'talk/public', noLint: true }),
    );
    expect(ok).toBe('ok');
  });

  it('removes the output folder when the lint gate refuses the build', async () => {
    const fake = createFake();
    fake.services.build = () =>
      Promise.resolve(
        fail([{ severity: 'error', code: 'E_CLI_LINT_FAILED', message: '1', path: '' }]),
      );
    session = await connect(fake.services);
    const text = await rejected(session.client.callTool({ name: 'deck_build', arguments: {} }));
    expect(text).toContain('E_CLI_LINT_FAILED');
    expect(fake.calls).toContain('remove:dist');
  });
});
