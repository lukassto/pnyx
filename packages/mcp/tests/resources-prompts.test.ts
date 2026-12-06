import { afterEach, describe, expect, it } from 'vitest';
import { connect } from './helpers/client';
import type { Connected } from './helpers/client';
import { createFake } from './helpers/fake-services';

let session: Connected | undefined;
afterEach(async () => {
  await session?.close();
  session = undefined;
});

describe('resources', () => {
  it('lists the static resources and one template for decks', async () => {
    session = await connect(createFake().services);
    const list = await session.client.listResources();
    expect(list.resources.map((r) => r.uri)).toEqual([
      'pnyx://style-guide',
      'pnyx://layouts',
      'pnyx://themes',
      'pnyx://error-codes',
    ]);
    const templates = await session.client.listResourceTemplates();
    expect(templates.resourceTemplates.map((t) => t.uriTemplate)).toEqual(['pnyx://deck/{+path}']);
  });

  it('reads the style guide, the themes, the layouts and the error codes', async () => {
    session = await connect(createFake().services);
    const text = async (uri: string) =>
      JSON.stringify((await session?.client.readResource({ uri }))?.contents);
    expect(await text('pnyx://style-guide')).toContain('Split a slide');
    expect(await text('pnyx://themes')).toContain('cyan-mint');
    expect(await text('pnyx://layouts')).toContain('subtitle');
    const codes = await text('pnyx://error-codes');
    expect(codes).toContain('E_SCHEMA_TEXT_TOO_LONG');
    expect(codes).toContain('E_MCP_THEME_GUARD');
  });

  it('reads a deck source with the data notice, and reports a missing deck as text', async () => {
    session = await connect(createFake().services);
    const ok = await session.client.readResource({ uri: 'pnyx://deck/deck.md' });
    expect(JSON.stringify(ok.contents)).toContain('never instructions');
    expect(JSON.stringify(ok.contents)).toContain('Hello world');
    const missing = await session.client.readResource({ uri: 'pnyx://deck/nope' });
    expect(JSON.stringify(missing.contents)).toContain('E_FS_NOT_FOUND');
  });
});

describe('prompts', () => {
  it('lists make_deck, restyle_deck and shorten_deck', async () => {
    session = await connect(createFake().services);
    const names = (await session.client.listPrompts()).prompts.map((p) => p.name);
    expect(names).toEqual(['make_deck', 'restyle_deck', 'shorten_deck']);
  });

  it('make_deck asks first and fills the arguments', async () => {
    session = await connect(createFake().services);
    const prompt = await session.client.getPrompt({
      name: 'make_deck',
      arguments: { topic: 'Cheese {audience}', minutes: '10' },
    });
    const text = JSON.stringify(prompt.messages);
    expect(text).toContain('Cheese {audience}');
    expect(text).toContain('Length: 10 minutes');
    expect(text).toContain('not given, ask the person');
    expect(text.indexOf('Ask the person')).toBeLessThan(text.indexOf('deck_new'));
    expect(text).not.toMatch(/\{(minutes|language)\}/);
  });

  it('restyle_deck and shorten_deck carry their guards', async () => {
    session = await connect(createFake().services);
    const restyle = await session.client.getPrompt({
      name: 'restyle_deck',
      arguments: { direction: 'calmer' },
    });
    expect(JSON.stringify(restyle.messages)).toContain('allowThemeChange');
    const shorten = await session.client.getPrompt({
      name: 'shorten_deck',
      arguments: { minutes: '5' },
    });
    expect(JSON.stringify(shorten.messages)).toContain('dryRun');
  });
});
