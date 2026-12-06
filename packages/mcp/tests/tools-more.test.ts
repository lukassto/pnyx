import { fail, ok } from '@pnyx/core';
import { afterEach, describe, expect, it } from 'vitest';
import type { Problem } from '../src/errors';
import { connect, data, textOf } from './helpers/client';
import type { Connected } from './helpers/client';
import { createFake } from './helpers/fake-services';
import type { Fake } from './helpers/fake-services';

let session: Connected | undefined;
afterEach(async () => {
  await session?.close();
  session = undefined;
});

async function call(fake: Fake, name: string, args: Record<string, unknown> = {}) {
  session ??= await connect(fake.services);
  return session.client.callTool({ name, arguments: args });
}

const finding = (over: Partial<Problem> = {}): Problem => ({
  severity: 'error',
  code: 'E_SCHEMA_TEXT_TOO_LONG',
  message: 'too long',
  path: 'title',
  ...over,
});

describe('deck_validate', () => {
  it('returns findings of the deck as a result, not as a failed call', async () => {
    const fake = createFake();
    fake.services.validate = () =>
      Promise.resolve(
        fail([
          finding({ slide: 2, fix: 'shorten', line: 7 }),
          finding({ severity: 'warning', code: 'E_SCHEMA_X' }),
        ]),
      );
    const result = await call(fake, 'deck_validate');
    expect(result.isError).toBeFalsy();
    expect(data(result)).toMatchObject({
      valid: false,
      errorCount: 1,
      warningCount: 1,
      truncated: false,
    });
    expect(
      (data(result).problems as { slide?: number; fix?: string; line?: number }[])[1],
    ).toMatchObject({
      slide: 2,
      fix: 'shorten',
      line: 7,
    });
  });

  it('merges browser findings once and reports whether the browser lint ran', async () => {
    const fake = createFake();
    const overflow = finding({
      severity: 'warning',
      code: 'E_LINT_ORPHAN_WORD',
      slide: 1,
      path: 'frame',
    });
    fake.services.validate = () => Promise.resolve(ok({ file: 'deck.md', warnings: [overflow] }));
    fake.services.lint = () => Promise.resolve(ok({ problems: [overflow], browserLint: true }));
    const result = await call(fake, 'deck_validate', { browser: true });
    expect(data(result)).toMatchObject({ browserLint: true, errorCount: 0, warningCount: 1 });
  });

  it('fails the call when the browser lint itself cannot run', async () => {
    const fake = createFake();
    fake.services.lint = () => Promise.resolve(fail([finding({ code: 'E_FS_NOT_FOUND' })]));
    const result = await call(fake, 'deck_validate', { browser: true });
    expect(result.isError).toBe(true);
  });

  it('caps the listed findings but keeps the counts complete', async () => {
    const fake = createFake();
    const many = Array.from({ length: 130 }, (_, i) =>
      finding({ path: `f${String(i).padStart(3, '0')}` }),
    );
    fake.services.validate = () => Promise.resolve(fail(many));
    const result = await call(fake, 'deck_validate');
    expect(data(result)).toMatchObject({ errorCount: 130, truncated: true });
    expect(data(result).problems).toHaveLength(100);
  });
});

describe('deck_catalog', () => {
  it('returns only the asked sections and marks project layout errors as data', async () => {
    const fake = createFake();
    fake.services.layouts = () =>
      Promise.resolve([
        { type: 'mine', source: 'project' as const, fields: ['a'], invalid: 'bad yaml' },
      ]);
    const result = await call(fake, 'deck_catalog', {
      deck: 'talk/deck.md',
      sections: ['layouts', 'themes', 'icons', 'animations', 'limits', 'workflow'],
    });
    const d = data(result);
    expect(Object.keys(d).sort()).toEqual(
      ['animations', 'dataNotice', 'icons', 'layouts', 'limits', 'themes', 'workflow'].sort(),
    );
    expect(d.layouts).toEqual([
      { type: 'mine', source: 'project', fields: ['a'], invalid: 'bad yaml' },
    ]);
    expect((d.themes as { name: string }[]).map((t) => t.name)).toContain('mono-bw');
    expect(d.limits).toMatchObject({ maxSlides: 60 });
  });

  it('is limited by the sections argument', async () => {
    const result = await call(createFake(), 'deck_catalog', { sections: ['limits'] });
    expect(Object.keys(data(result)).sort()).toEqual(['dataNotice', 'limits']);
  });
});

describe('deck_build', () => {
  it('passes the output folder and reports a failed lint gate with its findings', async () => {
    const fake = createFake();
    let seen = '';
    fake.services.build = (input) => {
      seen = input.output;
      return Promise.resolve(fail([finding({ code: 'E_CLI_LINT_FAILED', message: '2 errors' })]));
    };
    const result = await call(fake, 'deck_build', { output: 'public' });
    expect(seen).toBe('public');
    expect(result.isError).toBe(true);
    expect(textOf(result)).toMatch(/^\[E_CLI_LINT_FAILED\]/);
  });
});

describe('deck_render failures', () => {
  it('passes other shot errors through', async () => {
    const fake = createFake();
    fake.services.shots = () => Promise.resolve(fail([finding({ code: 'E_CLI_EXPORT_FAILED' })]));
    const failed = await call(fake, 'deck_render', { slides: ['point'] });
    expect(textOf(failed)).toMatch(/^\[E_CLI_EXPORT_FAILED\]/);
  });

  it('skips a contact sheet that is too large', async () => {
    const fake = createFake();
    fake.services.shots = () =>
      Promise.resolve(ok({ images: [], contactSheet: new Uint8Array(3_000_000), warnings: [] }));
    const result = await call(fake, 'deck_render');
    expect(result.isError).toBeFalsy();
    expect(data(result).skipped).toEqual([{ id: 'contact-sheet', reason: 'too large' }]);
    expect(data(result).hasContactSheet).toBe(false);
  });
});

describe('deck_templates', () => {
  it('passes other template errors through', async () => {
    const fake = createFake();
    fake.services.template = () =>
      Promise.resolve(fail([finding({ code: 'E_CLI_TEMPLATE_INVALID' })]));
    const result = await call(fake, 'deck_templates', { name: 'x' });
    expect(textOf(result)).toMatch(/^\[E_CLI_TEMPLATE_INVALID\]/);
  });
});

describe('deck_new', () => {
  it('passes a refusal to overwrite through', async () => {
    const fake = createFake();
    fake.services.init = () => Promise.resolve(fail([finding({ code: 'E_FS_EXISTS' })]));
    const result = await call(fake, 'deck_new', { dir: 'x' });
    expect(textOf(result)).toMatch(/^\[E_FS_EXISTS\]/);
  });
});
