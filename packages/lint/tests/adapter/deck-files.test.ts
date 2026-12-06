import type { RenderOutput } from '@pnyx/render';
import { describe, expect, it } from 'vitest';
import { decode, withDeck } from '../../src/adapter/deck-files';
import type { FsPort } from '../../src/adapter/ports';

const memoryFs = (): FsPort & { written: string[]; removed: string[] } => {
  const written: string[] = [];
  const removed: string[] = [];
  return {
    written,
    removed,
    makeTempDir: () => Promise.resolve('/tmp/x'),
    write: (dir, path) => {
      written.push(`${dir}/${path}`);
      return Promise.resolve();
    },
    remove: (dir) => {
      removed.push(dir);
      return Promise.resolve();
    },
    url: (dir, path) => `file://${dir}/${path}`,
  };
};

const output = { files: [{ path: 'index.html', content: '<p>hi</p>' }] } as unknown as RenderOutput;

describe('decode', () => {
  it('keeps strings and decodes bytes', () => {
    expect(decode('a')).toBe('a');
    expect(decode(new TextEncoder().encode('b'))).toBe('b');
  });
});

describe('withDeck', () => {
  it('writes the output and the assets, hands over the index and removes the folder', async () => {
    const fs = memoryFs();
    const result = await withDeck(fs, output, { 'a.png': new Uint8Array(1) }, (deck) =>
      Promise.resolve(deck.index),
    );
    expect(result).toEqual({ ok: true, value: '<p>hi</p>' });
    expect(fs.written).toEqual(['/tmp/x/index.html', '/tmp/x/a.png']);
    expect(fs.removed).toEqual(['/tmp/x']);
  });

  it('turns a thrown error into a lint issue and still removes the folder', async () => {
    const fs = memoryFs();
    const result = await withDeck(fs, output, undefined, () => Promise.reject(new Error('boom')));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error[0]?.code).toBe('E_LINT_PAGE_FAILED');
    expect(fs.removed).toEqual(['/tmp/x']);
  });
});
