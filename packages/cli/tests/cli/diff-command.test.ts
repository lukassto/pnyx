import { ok } from '@pnyx/core';
import { describe, expect, it } from 'vitest';
import type { GitPort } from '@pnyx/app';
import { fakeBrowser } from '@pnyx/app/testing';
import { runCli } from '../helpers/host';

const deck = (...slides: string[]) =>
  `---\ntitle: D\nlang: en\n---\n\n${slides.map((s, i) => `::: statement\nid: s${i}\ntext: ${s}\n:::\n`).join('\n---\n\n')}`;

describe('diff command', () => {
  it('says so when the decks are the same', async () => {
    const r = await runCli(['diff', 'a.md', 'b.md'], {
      files: { 'a.md': deck('x'), 'b.md': deck('x') },
    });
    expect(r.code).toBe(0);
    expect(r.out).toContain('same slides');
  });
  it('lists changed, added and removed slides', async () => {
    const r = await runCli(['diff', 'a.md', 'b.md'], {
      files: { 'a.md': deck('one', 'two'), 'b.md': deck('one', 'changed', 'new') },
    });
    expect(r.code).toBe(0);
    expect(r.out).toContain('s1');
    expect(r.out).toContain('s2');
    expect(r.out).not.toContain('same slides');
  });
  it('puts the data of --json together', async () => {
    const r = await runCli(['diff', 'a.md', 'b.md', '--json'], {
      files: { 'a.md': deck('one', 'two'), 'b.md': deck('one') },
    });
    const data = (JSON.parse(r.out) as { data: { removed: unknown[]; visual: unknown } }).data;
    expect(data.removed).toHaveLength(1);
    expect(data.visual).toBeNull();
  });
  it('reads a git revision from the git port, with the path made project relative', async () => {
    const asked: string[] = [];
    const git: GitPort = {
      show: (ref, path) => Promise.resolve((asked.push(`${ref}|${path}`), ok(deck('old')))),
    };
    const r = await runCli(['diff', 'HEAD:deck.md', 'deck.md'], {
      files: { 'deck.md': deck('new') },
      deps: { git },
    });
    expect(r.code).toBe(0);
    expect(asked).toEqual(['HEAD|deck.md']);
    expect(r.out).toContain('s0');
  });
  it('rejects a side outside the project, for both file and git forms', async () => {
    const files = { 'deck.md': deck('x') };
    expect((await runCli(['diff', '../a.md', 'deck.md'], { files })).code).not.toBe(0);
    expect((await runCli(['diff', 'deck.md', '../a.md'], { files })).code).not.toBe(0);
    expect((await runCli(['diff', 'HEAD:../a.md', 'deck.md'], { files })).code).not.toBe(0);
  });
  it('rejects an output path outside the project', async () => {
    const r = await runCli(['diff', 'a.md', 'b.md', '--visual', '-o', '../x.png'], {
      files: { 'a.md': deck('x'), 'b.md': deck('y') },
    });
    expect(r.code).not.toBe(0);
  });
  it('renders a visual strip, reports it and honours --output', async () => {
    const { port } = fakeBrowser();
    const r = await runCli(['diff', 'a.md', 'b.md', '--visual', '-o', 'out/strip.png'], {
      files: { 'a.md': deck('one'), 'b.md': deck('two') },
      deps: { browser: port },
    });
    expect(r.code).toBe(0);
    expect(r.files.has('out/strip.png')).toBe(true);
    expect(r.out).toContain('out/strip.png');
    expect(r.out).toContain('1 changed slides');
  });
  it('reports no picture for a visual diff of equal decks', async () => {
    const { port } = fakeBrowser();
    const r = await runCli(['diff', 'a.md', 'b.md', '--visual'], {
      files: { 'a.md': deck('x'), 'b.md': deck('x') },
      deps: { browser: port },
    });
    expect(r.out).toContain('same slides');
    expect(r.files.has('dist/diff.png')).toBe(false);
  });
});
