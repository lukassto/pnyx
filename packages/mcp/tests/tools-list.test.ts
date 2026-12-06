import { DEFAULTS } from '@pnyx/core';
import { afterEach, describe, expect, it } from 'vitest';
import { TOOLS } from '../src/tools/index';
import { connect } from './helpers/client';
import type { Connected } from './helpers/client';
import { createFake } from './helpers/fake-services';

let session: Connected | undefined;
afterEach(async () => {
  await session?.close();
  session = undefined;
});

describe('tools/list', () => {
  it('lists the eight tools in call order, the same on every call', async () => {
    session = await connect(createFake().services);
    const first = await session.client.listTools();
    const second = await session.client.listTools();
    expect(first.tools.map((t) => t.name)).toEqual([
      'deck_templates',
      'deck_new',
      'deck_catalog',
      'deck_get',
      'deck_apply',
      'deck_validate',
      'deck_render',
      'deck_build',
    ]);
    expect(JSON.stringify(second.tools)).toBe(JSON.stringify(first.tools));
  });

  it('gives every tool an output schema, a title and all four annotations', async () => {
    session = await connect(createFake().services);
    for (const tool of (await session.client.listTools()).tools) {
      expect(tool.outputSchema, tool.name).toBeDefined();
      expect(tool.title, tool.name).toBeTruthy();
      expect(Object.keys(tool.annotations ?? {}).sort(), tool.name).toEqual([
        'destructiveHint',
        'idempotentHint',
        'openWorldHint',
        'readOnlyHint',
      ]);
    }
  });

  it('marks reads as read-only and the edit as destructive', async () => {
    session = await connect(createFake().services);
    const by = new Map(
      (await session.client.listTools()).tools.map((t) => [t.name, t.annotations]),
    );
    for (const name of ['deck_get', 'deck_validate', 'deck_catalog', 'deck_templates'])
      expect(by.get(name)?.readOnlyHint, name).toBe(true);
    expect(by.get('deck_apply')?.destructiveHint).toBe(true);
    expect(by.get('deck_new')?.destructiveHint).toBe(false);
  });

  it('quotes content limits from core and states the call order', () => {
    const apply = TOOLS.find((t) => t.name === 'deck_apply')?.description ?? '';
    expect(apply).toContain(`at most ${DEFAULTS.deck.maxSlides} slides`);
    expect(apply).toContain(`${DEFAULTS.ops.maxOperations} operations`);
    expect(apply).toContain(`titles ${DEFAULTS.text.title} characters`);
    expect(apply).not.toMatch(/\{\w+\}/);
    expect(apply).toContain('Call deck_catalog first');
    for (const tool of TOOLS) expect(tool.description, tool.name).not.toMatch(/\{\w+\}/);
  });

  it('puts the call order into the server instructions', async () => {
    session = await connect(createFake().services);
    expect(session.client.getInstructions()).toContain('deck_catalog');
  });
});
