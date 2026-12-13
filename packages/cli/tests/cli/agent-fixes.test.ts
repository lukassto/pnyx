import { fakeBrowser, VALID_DECK } from '@pnyx/app/testing';
import { describe, expect, it } from 'vitest';
import { runCli } from '../helpers/host';
import type { Ran } from '../helpers/host';

const json = (r: Ran) =>
  JSON.parse(r.out) as {
    ok: boolean;
    data: { files: { path: string }[] };
    errors: { code: string; fix?: string }[];
  };

// Not in the serializer's canonical form, so any normalising write would change the bytes.
const LOOSE = `---\ntitle: "Loose"\n---\n\n\n::: statement\ntext: "Hello there"\n:::\n\nNotes:\nHi\n`;

describe('validate and lint are read-only', () => {
  it.each([['validate'], ['lint']])('%s leaves deck.md and the folder untouched', async (cmd) => {
    const r = await runCli([cmd, '--quiet'], { files: { 'deck.md': LOOSE } });
    expect(r.code, r.err).toBe(0);
    expect(new TextDecoder().decode(r.files.get('deck.md'))).toBe(LOOSE);
    expect([...r.files.keys()]).toEqual(['deck.md']);
  });
});

describe('build into a folder outside the project', () => {
  it.each([['../elsewhere'], ['/tmp/elsewhere']])('%s fails and never says built', async (out) => {
    const r = await runCli(['build', '--no-lint', '-o', out, '--json']);
    expect(r.code).not.toBe(0);
    const body = json(r);
    expect(body.ok).toBe(false);
    expect(body.errors[0]?.code).toBe('E_FS_OUTSIDE_ROOT');
    expect(body.errors[0]?.fix).toContain('parent folder');
    expect([...r.files.keys()]).toEqual(['deck.md']);
  });
});

describe('render picks slides and a window size', () => {
  const THREE = `${VALID_DECK}\n---\n\n::: statement\nid: third\ntext: A third point.\n:::\n\nNotes:\nEnd.\n`;

  it('renders a range at a size', async () => {
    const { port } = fakeBrowser();
    const r = await runCli(
      ['render', '--slides', '1,3', '--size', '1280x720', '-o', 's', '--json', '--quiet'],
      { files: { 'deck.md': THREE }, deps: { browser: port } },
    );
    expect(r.code, r.err).toBe(0);
    expect(json(r).data.files.map((f) => f.path)).toEqual(['s/01-opening.png', 's/03-third.png']);
  });

  it.each([
    ['--size', '1280'],
    ['--width', 'wide'],
  ])('refuses %s %s with E_CLI_SIZE_INVALID as a usage error', async (flag, value) => {
    const r = await runCli(['render', flag, value, '--json']);
    expect(r.code).toBe(2);
    expect(json(r).errors[0]?.code).toBe('E_CLI_SIZE_INVALID');
  });
});

describe('layout show prints one slide type on demand', () => {
  it('lists the fields and a deck.md block that validates', async () => {
    const r = await runCli(['layout', 'show', 'table', '--json']);
    expect(r.code, r.err).toBe(0);
    const data = (JSON.parse(r.out) as { data: { fields: { name: string }[]; block: string } })
      .data;
    expect(data.fields.map((f) => f.name)).toEqual(['title', 'columns', 'rows', 'highlight']);
    expect(data.block).toMatch(/^::: table\n[\s\S]*\n:::$/);
    const deck = `---\ntitle: Check\n---\n\n${data.block}\n\nNotes:\nSay it.\n`;
    const valid = await runCli(['validate', '--json'], { files: { 'deck.md': deck } });
    expect(valid.code, valid.out).toBe(0);
  });

  it('names the nearest type for a misspelt one', async () => {
    const r = await runCli(['layout', 'show', 'statementx', '--json']);
    expect(r.code).not.toBe(0);
    expect(json(r).errors[0]?.fix).toMatch(/^Did you mean "statement"\?/);
  });
});
