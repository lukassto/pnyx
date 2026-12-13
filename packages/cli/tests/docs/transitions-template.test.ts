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
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const pkg = path.resolve(import.meta.dirname, '../..');
const root = path.resolve(pkg, '../..');
const bin = path.join(pkg, 'dist/bin.js');
const base = path.join(root, 'examples/templates');
const template = path.join(base, 'transitions');
const sample = path.join(base, 'samples/from-bean-to-cup');
const read = (file: string): string => readFileSync(file, 'utf8');
let work = '';

beforeAll(() => {
  work = realpathSync(mkdtempSync(path.join(tmpdir(), 'pnyx-transitions-')));
  cpSync(base, path.join(work, 'templates'), {
    recursive: true,
    filter: (src) => !/[\\/](dist|shots|\.pnyx)([\\/]|$)/.test(src),
  });
});
afterAll(() => {
  rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

function run(cwd: string, ...args: string[]) {
  return spawnSync(process.execPath, [bin, ...args], { cwd, encoding: 'utf8' });
}

/** Every file below a folder, as paths relative to it. */
function files(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => path.relative(dir, path.join(e.parentPath, e.name)).replaceAll('\\', '/'))
    .sort();
}

/** The names the script defines as transitions, in the order of the file. */
const scriptNames = (dir: string): string[] =>
  [...read(path.join(dir, 'scripts/transitions.js')).matchAll(/^ {2}(\w+): \{\n {4}dur:/gm)].map(
    (m) => m[1] ?? '',
  );

/** The transitions of pnyx itself, chosen with the `_transition:` look field of a slide. */
const NATIVE = ['fade', 'slide', 'rise', 'zoom', 'wipe', 'iris', 'diag', 'scan', 'flip', 'glitch', 'morph'];

/** The transition names the layout data of a deck asks for, and those of pnyx it chooses. */
const deckNames = (dir: string): { script: string[]; native: string[] } => {
  const text = read(path.join(dir, 'deck.md'));
  const all = (re: RegExp): string[] => [...text.matchAll(re)].map((m) => m[1] ?? '');
  return { script: all(/^ {2}transition: (\w+)$/gm), native: all(/^_transition: ([\w-]+)$/gm) };
};

describe('the transitions template', () => {
  it('lists the template in the template folder', () => {
    const r = run(path.join(work, 'templates'), 'template', 'list', '--json');
    expect(r.status, r.stdout + r.stderr).toBe(0);
    const names = (JSON.parse(r.stdout) as { data: { templates: { name: string }[] } }).data.templates.map(
      (t) => t.name,
    );
    expect(names).toContain('transitions');
  });

  it('starts a deck with new --template that validates and builds', () => {
    const cwd = path.join(work, 'templates');
    const made = run(cwd, 'new', 'my-talk', '--template', 'transitions', '--title', 'My talk', '--yes');
    expect(made.status, made.stdout + made.stderr).toBe(0);
    const deck = path.join(cwd, 'my-talk');
    for (const f of ['deck.md', 'custom.css', 'theme.pnyx', 'scripts/transitions.js'])
      expect(existsSync(path.join(deck, f)), f).toBe(true);
    const valid = run(deck, 'validate', '--json');
    expect(valid.status, valid.stdout + valid.stderr).toBe(0);
    expect((JSON.parse(valid.stdout) as { warnings: unknown[] }).warnings).toEqual([]);
    const built = run(deck, 'build');
    expect(built.status, built.stdout + built.stderr).toBe(0);
    expect(existsSync(path.join(deck, 'dist/index.html'))).toBe(true);
    expect(read(path.join(deck, 'dist/index.html'))).toContain('data-layout="chapter"');
  });

  it('builds the sample with every layout of the template in use or available', () => {
    const deck = path.join(work, 'templates/samples/from-bean-to-cup');
    const valid = run(deck, 'validate', '--json');
    expect(valid.status, valid.stdout + valid.stderr).toBe(0);
    expect((JSON.parse(valid.stdout) as { warnings: unknown[] }).warnings).toEqual([]);
    const built = run(deck, 'build');
    expect(built.status, built.stdout + built.stderr).toBe(0);
    expect(existsSync(path.join(deck, 'dist/notes.html'))).toBe(true);
  });

  it('gives the sample the layouts, icons, script and tools of the template, and only a palette of its own', () => {
    const shared = (dir: string) => files(dir).filter((f) => /^(layouts|icons|scripts)\//.test(f));
    expect(shared(sample)).toEqual(shared(template));
    for (const f of shared(template)) expect(read(path.join(sample, f)), f).toBe(read(path.join(template, f)));
    expect(read(path.join(sample, 'tools/make-backgrounds.py'))).toBe(
      read(path.join(template, 'tools/make-backgrounds.py')),
    );
    const body = (css: string) => css.replace(/\/\* palette:start[\s\S]*?palette:end \*\//, '');
    expect(body(read(path.join(sample, 'custom.css')))).toBe(body(read(path.join(template, 'custom.css'))));
  });

  it('asks only for transitions that exist, and documents those of the script', () => {
    const known = scriptNames(template);
    expect(known.length).toBeGreaterThanOrEqual(13);
    for (const dir of [template, sample]) {
      const { script, native } = deckNames(dir);
      for (const name of script) expect(known, `${dir}: ${name}`).toContain(name);
      for (const name of native) expect(NATIVE, `${dir}: ${name}`).toContain(name);
    }
    const readme = read(path.join(template, 'README.md'));
    for (const name of known) expect(readme, name).toContain(`| \`${name}\` |`);
  });

  it('keeps the sample on a different transition for every slide after the first', () => {
    const { script, native } = deckNames(sample);
    const names = [...script, ...native];
    expect(new Set(names).size).toBe(names.length);
    expect(names.length).toBe(14);
  });

  it('keeps the pictures small', () => {
    for (const dir of [template, sample]) {
      const total = files(path.join(dir, 'assets'))
        .map((f) => readFileSync(path.join(dir, 'assets', f)).length)
        .reduce((sum, n) => sum + n, 0);
      expect(total, dir).toBeLessThan(1_500_000);
    }
  });
});
