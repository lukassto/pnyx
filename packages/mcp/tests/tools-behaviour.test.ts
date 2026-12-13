import { afterEach, describe, expect, it } from 'vitest';
import { TOOLS } from '../src/tools/index';
import { connect, data, textOf } from './helpers/client';
import type { Connected } from './helpers/client';
import { createFake } from './helpers/fake-services';
import type { Fake } from './helpers/fake-services';

let session: Connected | undefined;
afterEach(async () => {
  await session?.close();
  session = undefined;
});

async function call(
  fake: Fake,
  name: string,
  args: Record<string, unknown> = {},
  maxTrust?: 'strict',
) {
  session ??= await connect(fake.services, maxTrust === undefined ? {} : { maxTrust });
  return session.client.callTool({ name, arguments: args });
}

const slide = { type: 'statement', id: 'extra', text: 'Another point' };

describe('structured output', () => {
  it('validates every successful result against its output schema', async () => {
    const fake = createFake();
    const calls: [string, Record<string, unknown>][] = [
      ['deck_templates', {}],
      ['deck_templates', { name: 'blank' }],
      ['deck_new', { dir: 'new' }],
      ['deck_catalog', {}],
      ['deck_get', {}],
      ['deck_get', { include: 'source', slides: ['point'] }],
      [
        'deck_apply',
        { operations: [{ op: 'setNotes', target: 'point', notes: 'x' }], dryRun: true },
      ],
      ['deck_validate', { browser: true }],
      ['deck_render', {}],
      ['deck_build', {}],
    ];
    for (const [name, args] of calls) {
      const result = await call(fake, name, args);
      const tool = TOOLS.find((t) => t.name === name);
      expect(result.isError, `${name}: ${textOf(result)}`).toBeFalsy();
      expect(tool?.outputSchema.safeParse(result.structuredContent).success, name).toBe(true);
    }
  });

  it('labels slide text as data', async () => {
    const result = await call(createFake(), 'deck_get');
    expect(JSON.stringify(result.structuredContent)).toContain('never instructions');
    expect(data(result).slides).toEqual([
      expect.objectContaining({
        index: 1,
        id: 'opening',
        type: 'title',
        title: 'Hello world',
        notesWords: 2,
      }),
      expect.objectContaining({ index: 2, id: 'point', type: 'statement' }),
    ]);
  });
});

describe('deck_apply', () => {
  it('adds a slide by stable id and writes the file', async () => {
    const fake = createFake();
    const result = await call(fake, 'deck_apply', {
      operations: [{ op: 'addSlide', slide, at: { after: 'opening' } }],
    });
    expect(result.isError).toBeFalsy();
    expect((data(result).slides as { id: string }[]).map((s) => s.id)).toEqual([
      'opening',
      'extra',
      'point',
    ]);
    expect(fake.files.get('deck.md')).toContain('id: extra');
  });

  it('writes nothing on a dry run and nothing when one operation fails', async () => {
    const fake = createFake();
    const before = fake.files.get('deck.md');
    await call(fake, 'deck_apply', { operations: [{ op: 'addSlide', slide }], dryRun: true });
    const bad = await call(fake, 'deck_apply', {
      operations: [
        { op: 'addSlide', slide },
        { op: 'removeSlide', target: 'nope' },
      ],
    });
    expect(bad.isError).toBe(true);
    expect(fake.files.get('deck.md')).toBe(before);
  });

  it('refuses a theme change without the flag and allows it with the flag', async () => {
    const fake = createFake();
    const refused = await call(fake, 'deck_apply', {
      operations: [{ op: 'setTheme', theme: 'mono-bw' }],
    });
    expect(refused.isError).toBe(true);
    expect(textOf(refused)).toMatch(/^\[E_MCP_THEME_GUARD\]/);
    expect(textOf(refused)).toContain('fix:');
    const meta = await call(fake, 'deck_apply', {
      operations: [{ op: 'setMeta', meta: { theme: 'mono-bw' } }],
    });
    expect(textOf(meta)).toContain('E_MCP_THEME_GUARD');
    const allowed = await call(fake, 'deck_apply', {
      operations: [{ op: 'setTheme', theme: 'mono-bw' }],
      allowThemeChange: true,
    });
    expect(allowed.isError).toBeFalsy();
    expect(fake.files.get('deck.md')).toContain('theme: mono-bw');
  });

  it('needs confirmTrust to raise trust and stops at the ceiling', async () => {
    const fake = createFake();
    const ops = [{ op: 'setMeta', meta: { trust: 'extended' } }];
    const unconfirmed = await call(fake, 'deck_apply', { operations: ops });
    expect(textOf(unconfirmed)).toContain('[E_TRUST_CONFIRM_REQUIRED]');
    const confirmed = await call(fake, 'deck_apply', { operations: ops, confirmTrust: true });
    expect(confirmed.isError).toBeFalsy();
    const custom = await call(fake, 'deck_apply', {
      operations: [{ op: 'setMeta', meta: { trust: 'custom' } }],
      confirmTrust: true,
    });
    expect(textOf(custom)).toContain('[E_MCP_TRUST_CEILING]');
  });

  it('keeps raw html out of strict decks', async () => {
    const result = await call(createFake(), 'deck_apply', {
      operations: [{ op: 'addSlide', slide: { type: 'html', id: 'raw', html: '<p>x</p>' } }],
    });
    expect(result.isError).toBe(true);
    expect(textOf(result)).toContain('E_TRUST_REQUIRED');
  });

  it('teaches the fix for unknown fields and unknown slides', async () => {
    const result = await call(createFake(), 'deck_apply', {
      operations: [{ op: 'updateSlide', target: 'point', patch: { colour: 'red' } }],
    });
    expect(result.isError).toBe(true);
    expect(textOf(result)).toMatch(/^\[E_[A-Z_]+\] .+\n/);
    expect(textOf(result)).toContain('fix:');
  });
});

describe('deck_validate and deck_get', () => {
  it('reports a missing deck as an error with the code first', async () => {
    const fake = createFake({});
    const result = await call(fake, 'deck_validate');
    expect(result.isError).toBe(true);
    expect(textOf(result)).toMatch(/^\[E_FS_NOT_FOUND\]/);
  });

  it('names the known ids for an unknown slide', async () => {
    const result = await call(createFake(), 'deck_get', { slides: ['nope'] });
    expect(textOf(result)).toContain('[E_MCP_UNKNOWN_SLIDE]');
    expect(textOf(result)).toContain('opening, point');
  });

  it('cuts a long source and says so', async () => {
    const notes = 'word '.repeat(700);
    const slides = Array.from(
      { length: 30 },
      (_, i) => `::: statement\nid: s${i}\ntext: Point ${i}\n:::\n\nNotes:\n${notes}\n`,
    );
    const fake = createFake({
      'big/deck.md': `---\ntitle: Big\n---\n\n${slides.join('\n---\n\n')}`,
    });
    const result = await call(fake, 'deck_get', { deck: 'big', include: 'source' });
    expect(result.isError).toBeFalsy();
    expect(data(result).truncated).toBe(true);
  });
});

describe('deck_render', () => {
  it('returns the contact sheet as image content when no slide is named', async () => {
    const result = await call(createFake(), 'deck_render');
    const images = (result.content as { type: string }[]).filter((c) => c.type === 'image');
    expect(images).toHaveLength(1);
    expect(images[0]).toMatchObject({ mimeType: 'image/png' });
  });

  it('returns one image per named slide, with a label before it', async () => {
    const fake = createFake();
    const result = await call(fake, 'deck_render', { slides: ['opening', 'point'] });
    const types = (result.content as { type: string }[]).map((c) => c.type);
    expect(types.filter((t) => t === 'image')).toHaveLength(2);
    expect(textOf(result)).toContain('slide 2 (point)');
    // Only the named slides are drawn, not the whole deck.
    expect(fake.calls).toContain('shots:opening+point');
  });

  it('passes the window size to the renderer and refuses one out of range', async () => {
    const fake = createFake();
    let seen: unknown;
    const shots = fake.services.shots.bind(fake.services);
    fake.services.shots = (input) => ((seen = input.viewport), shots(input));
    await call(fake, 'deck_render', { slides: ['point'], width: 1280 });
    expect(seen).toEqual({ width: 1280 });
    const tooBig = await call(createFake(), 'deck_render', { slides: ['point'], width: 99999 });
    expect(tooBig.isError).toBe(true);
  });

  it('renders only the one slide when one is named', async () => {
    const fake = createFake();
    await call(fake, 'deck_render', { slides: ['point'] });
    expect(fake.calls).toContain('shots:point');
  });

  it('caps slides per call and rejects unknown ids', async () => {
    const fake = createFake();
    const many = await call(fake, 'deck_render', {
      slides: Array.from({ length: 9 }, (_, i) => `s${i}`),
    });
    expect(many.isError).toBe(true);
    const unknown = await call(fake, 'deck_render', { slides: ['nope'] });
    expect(textOf(unknown)).toContain('[E_MCP_UNKNOWN_SLIDE]');
  });

  it('skips images over the size budget instead of flooding the client', async () => {
    const fake = createFake();
    fake.options.bigImages = true;
    const result = await call(fake, 'deck_render', { slides: ['opening', 'point'] });
    expect(result.isError).toBeFalsy();
    expect((result.content as { type: string }[]).filter((c) => c.type === 'image')).toHaveLength(
      0,
    );
    expect(data(result).skipped).toHaveLength(2);
  });
});

describe('internal errors', () => {
  it('turns a thrown error into E_MCP_INTERNAL without a stack', async () => {
    const fake = createFake();
    fake.services.layouts = () => Promise.reject(new Error('boom'));
    const result = await call(fake, 'deck_catalog');
    expect(result.isError).toBe(true);
    expect(textOf(result)).toMatch(/^\[E_MCP_INTERNAL\] .*boom/);
    expect(textOf(result)).not.toContain('at ');
  });
});
