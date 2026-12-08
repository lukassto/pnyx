import { spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { chromium } from 'playwright-core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { parseDeck } from '@pnyx/core';

const pkg = path.resolve(import.meta.dirname, '../..');
const root = path.resolve(pkg, '../..');
const bin = path.join(pkg, 'dist/bin.js');
const examplesDir = path.join(root, 'examples');
const names = readdirSync(examplesDir, { withFileTypes: true })
  .filter((e) => e.isDirectory() && existsSync(path.join(examplesDir, e.name, 'deck.md')))
  .map((e) => e.name)
  .sort();
const hasBrowser = existsSync(chromium.executablePath());
let work = '';

beforeAll(() => {
  work = realpathSync(mkdtempSync(path.join(tmpdir(), 'pnyx-examples-')));
});
afterAll(() => {
  // Windows keeps a folder locked for a moment after a child process that used it has ended.
  rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

/** Runs the built CLI on a copy of an example, never with --force. */
function run(name: string, ...args: string[]) {
  return spawnSync(process.execPath, [bin, ...args, '--json'], {
    cwd: path.join(work, name),
    encoding: 'utf8',
  });
}

describe('examples', () => {
  it('has the decks the examples README lists', () => {
    const readme = readFileSync(path.join(examplesDir, 'README.md'), 'utf8');
    expect(names).toEqual(
      expect.arrayContaining([
        'agent-brief',
        'intro-de',
        'intro-ru',
        'lightning-5min',
        'media',
        'showcase',
        'starter',
        'talk-30min',
      ]),
    );
    for (const name of names) expect(readme, name).toContain(`\`${name}\``);
  });

  describe.each(names)('%s', (name) => {
    beforeAll(() => {
      cpSync(path.join(examplesDir, name), path.join(work, name), {
        recursive: true,
        filter: (src) => !/[\\/](dist|shots|\.pnyx)([\\/]|$)/.test(src),
      });
    });

    it('validates without errors or warnings', () => {
      const r = run(name, 'validate');
      expect(r.status, r.stdout + r.stderr).toBe(0);
      expect((JSON.parse(r.stdout) as { warnings: unknown[] }).warnings).toEqual([]);
    });

    it('has notes on every slide and timings that match the duration', () => {
      const parsed = parseDeck(readFileSync(path.join(examplesDir, name, 'deck.md'), 'utf8'));
      expect(parsed.ok).toBe(true);
      if (!parsed.ok) return;
      const { deck } = parsed.value;
      for (const slide of deck.slides)
        expect(slide.notes.trim().length, slide.id).toBeGreaterThan(0);
      const timings = deck.slides.map((s) => s.timing);
      if (timings.every((t) => t !== undefined)) {
        const total = timings.reduce((sum, t) => sum + t, 0);
        expect(total).toBe((deck.meta.duration ?? 0) * 60);
      }
    });

    it('builds and lints with the lint gate on', () => {
      const build = run(name, 'build');
      expect(build.status, build.stdout + build.stderr).toBe(0);
      expect(existsSync(path.join(work, name, 'dist/index.html'))).toBe(true);
      expect(existsSync(path.join(work, name, 'dist/notes.html'))).toBe(true);
      if (hasBrowser) {
        const lint = run(name, 'lint');
        expect(lint.status, lint.stdout.slice(0, 2000)).toBe(0);
      }
    });
  });
});
