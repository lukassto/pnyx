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
/**
 * A design that breaks the size and contrast rules on purpose says so in its config, `lint: false`.
 * The 3D journey does: its text sits on a city drawn behind the slides, with small type and scene labels.
 */
const lintOff = (name: string): boolean => {
  const config = path.join(examplesDir, name, 'pnyx.config.yaml');
  return existsSync(config) && /^lint:\s*false\s*$/m.test(readFileSync(config, 'utf8'));
};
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
        'space-journey',
        'talk-30min',
      ]),
    );
    for (const name of names) expect(readme, name).toContain(`\`${name}\``);
  });

  it('keeps the engine and the theme pack of space-journey equal to the world-journey template', () => {
    const pack = path.join(root, 'packages/app/builtin-templates/world-journey');
    const sample = path.join(examplesDir, 'space-journey');
    for (const file of [
      'scripts/engine.js',
      'themes/journey/theme.pnyx',
      'themes/journey/custom.css',
      ...readdirSync(path.join(pack, 'themes/journey/layouts'), { recursive: true, encoding: 'utf8' })
        .filter((f) => f.includes('.'))
        .map((f) => `themes/journey/layouts/${f}`),
    ])
      expect(readFileSync(path.join(sample, file), 'utf8'), file).toBe(
        readFileSync(path.join(pack, file), 'utf8'),
      );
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

    it('builds, and lints unless its config turns the lint off', () => {
      // The lint below is the browser lint of the deck. The build gate would run it a second time,
      // and a fill deck is measured at five windows, so the build leaves it out.
      const build = run(name, 'build', '--no-lint');
      expect(build.status, build.stdout + build.stderr).toBe(0);
      expect(existsSync(path.join(work, name, 'dist/index.html'))).toBe(true);
      expect(existsSync(path.join(work, name, 'dist/notes.html'))).toBe(true);
      if (hasBrowser && !lintOff(name)) {
        const lint = run(name, 'lint');
        expect(lint.status, lint.stdout.slice(0, 2000)).toBe(0);
      }
      // A fill deck is measured at five windows: about 20 s for atelier and starter on a laptop, so
      // a CI runner that shares its two cores with the other browser tests gets room.
    }, 120_000);
  });
});

describe('the project templates', () => {
  it('creates a deck from the decision template that validates and builds', () => {
    const home = path.join(work, 'template-home');
    cpSync(path.join(examplesDir, 'templates'), path.join(home, 'templates'), { recursive: true });
    const cli = (cwd: string, ...args: string[]) =>
      spawnSync(process.execPath, [bin, ...args, '--json'], { cwd, encoding: 'utf8' });
    const made = cli(home, 'new', 'proj', '--template', 'decision-deck', '--title', 'Test', '--yes');
    expect(made.status, made.stdout + made.stderr).toBe(0);
    const proj = path.join(home, 'proj');
    const valid = cli(proj, 'validate');
    expect(valid.status, valid.stdout + valid.stderr).toBe(0);
    expect((JSON.parse(valid.stdout) as { warnings: unknown[] }).warnings).toEqual([]);
    const build = cli(proj, 'build');
    expect(build.status, build.stdout + build.stderr).toBe(0);
    const page = readFileSync(path.join(proj, 'dist/index.html'), 'utf8');
    expect(page).toContain('window.DD_MODEL');
    expect(page).not.toMatch(/new Function|eval\(/);
  });
});
