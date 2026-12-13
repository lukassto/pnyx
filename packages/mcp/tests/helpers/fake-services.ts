import { applyOperations, fail, ok, parseDeck, serializeDeck } from '@pnyx/core';
import type { DeckServices, LoadedDeck } from '../../src/ports';
import type { Problem } from '../../src/errors';

const DECK = `---
schemaVersion: 1
title: Test deck
lang: en
theme: cyan-mint
---

::: title
id: opening
title: Hello world
subtitle: A small deck
:::

Notes:
Say hello.

---

::: statement
id: point
text: One idea per slide
:::

Notes:
Pause here.
`;

/** 1x1 PNG, base64. */
const PNG = Uint8Array.from(
  Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==',
    'base64',
  ),
);

const missing = (path: string): Problem => ({
  severity: 'error',
  code: 'E_FS_NOT_FOUND',
  message: `Not found: ${path}`,
  path: '',
});

export interface Fake {
  readonly services: DeckServices;
  readonly files: Map<string, string>;
  readonly calls: string[];
  options: { bigImages: boolean };
}

/** In-memory services over the real core: parse, apply and serialize are not faked. */
export function createFake(initial: Record<string, string> = { 'deck.md': DECK }): Fake {
  const files = new Map(Object.entries(initial));
  const calls: string[] = [];
  const options = { bigImages: false };
  const file = (arg: string | undefined): string =>
    arg === undefined ? 'deck.md' : arg.endsWith('.md') ? arg : `${arg}/deck.md`;
  const load: DeckServices['load'] = (arg) => {
    calls.push('load');
    const path = file(arg);
    const source = files.get(path);
    if (source === undefined) return Promise.resolve(fail([missing(path)]));
    const parsed = parseDeck(source);
    if (!parsed.ok) return Promise.resolve(fail(parsed.error));
    const dir = path.split('/').slice(0, -1).join('/') || '.';
    const loaded: LoadedDeck = { file: path, dir, deck: parsed.value.deck, source, warnings: [] };
    return Promise.resolve(ok(loaded));
  };
  const services: DeckServices = {
    init: (input) => {
      calls.push('init');
      files.set(`${input.dir}/deck.md`, DECK);
      calls.push(`init:${input.template ?? ''}`);
      return Promise.resolve(
        ok({
          dir: input.dir,
          template: input.template ?? 'talk',
          files: [{ path: `${input.dir}/deck.md`, bytes: DECK.length }],
        }),
      );
    },
    load,
    async apply(input) {
      calls.push('apply');
      const loaded = await load(input.deck);
      if (!loaded.ok) return loaded;
      const outcome = applyOperations(
        loaded.value.deck,
        { operations: input.operations },
        { dryRun: input.dryRun, confirmTrust: input.confirmTrust },
      );
      if (!outcome.ok) return fail(outcome.error);
      if (outcome.value.applied) files.set(loaded.value.file, serializeDeck(outcome.value.deck));
      const { applied, diff, warnings, deck } = outcome.value;
      return ok({ file: loaded.value.file, applied, diff, warnings, deck });
    },
    async validate(input) {
      const loaded = await load(input.deck);
      return loaded.ok ? ok({ file: loaded.value.file, warnings: [] }) : loaded;
    },
    lint: () => Promise.resolve(ok({ problems: [], browserLint: false })),
    build: (input) =>
      Promise.resolve(
        ok({
          output: input.output,
          files: [{ path: 'index.html', bytes: 10 }],
          warnings: [],
          lint: 'passed' as const,
        }),
      ),
    async shots(input) {
      const loaded = await load(input.deck);
      if (!loaded.ok) return loaded;
      const bytes = options.bigImages ? new Uint8Array(3_000_000) : PNG;
      const images = loaded.value.deck.slides
        .map((s, i) => ({ id: s.id, index: i + 1, bytes }))
        .filter((image) => input.slide === undefined || image.id === input.slide)
        .filter((image) => input.ids === undefined || input.ids.includes(image.id));
      calls.push(`shots:${input.slide ?? input.ids?.join('+') ?? 'all'}`);
      return ok({ images, contactSheet: input.contactSheet ? PNG : undefined, warnings: [] });
    },
    exists: (path) => Promise.resolve(files.has(path)),
    remove(path) {
      calls.push(`remove:${path}`);
      for (const key of [...files.keys()])
        if (key === path || key.startsWith(`${path}/`)) files.delete(key);
      return Promise.resolve(ok(undefined));
    },
    layouts: () =>
      Promise.resolve([
        { type: 'title', source: 'builtin' as const, fields: ['title', 'subtitle'] },
      ]),
    templates: () =>
      Promise.resolve([
        {
          name: 'talk',
          title: 'Talk',
          description: 'A talk',
          origin: 'builtin' as const,
          variables: ['title'],
        },
        {
          name: 'blank',
          title: 'Blank',
          description: 'Two slides',
          origin: 'builtin' as const,
          variables: [],
        },
      ]),
    template: (name) =>
      Promise.resolve(
        name === 'blank'
          ? ok({
              name,
              title: 'Blank',
              description: 'Two slides',
              origin: 'builtin' as const,
              variables: [],
              slides: [{ id: 'a', type: 'title' }],
            })
          : fail([
              {
                severity: 'error' as const,
                code: 'E_CLI_TEMPLATE_NOT_FOUND',
                message: 'nope',
                path: '',
              },
            ]),
      ),
  };
  return { services, files, calls, options };
}
