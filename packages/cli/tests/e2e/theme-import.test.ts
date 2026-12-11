import { spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const pkg = path.resolve(import.meta.dirname, '../..');
const fixtures = path.resolve(pkg, '../app/tests/fixtures/theme-import');
const bin = path.join(pkg, 'dist/bin.js');
let work = '';
const pnyx = (args: string[], cwd = work) =>
  spawnSync(process.execPath, [bin, ...args], { cwd, encoding: 'utf8' });

beforeAll(() => {
  work = realpathSync(mkdtempSync(path.join(tmpdir(), 'pnyx-import-')));
});
afterAll(async () => {
  const { rm } = await import('node:fs/promises');
  await rm(work, { recursive: true, force: true });
});

describe('theme import on the built package', () => {
  it('imports a neutral page into a theme pack and builds a deck with it', () => {
    const init = pnyx(['new', 'imported', '--template', 'talk', '--title', 'Imported', '--yes', '--no-launch', '--json']);
    expect(init.status, init.stdout + init.stderr).toBe(0);
    const dir = path.join(work, 'imported');
    mkdirSync(path.join(dir, 'reference'));
    cpSync(path.join(fixtures, 'dark-gradient.html'), path.join(dir, 'reference/index.html'));

    const dry = pnyx(['theme', 'import', 'reference/index.html', '--name', 'house', '--dry-run', '--json'], dir);
    expect(dry.status, dry.stdout + dry.stderr).toBe(0);
    expect(existsSync(path.join(dir, 'themes/house'))).toBe(false);

    const run = pnyx(['theme', 'import', 'reference/index.html', '--name', 'house', '--json'], dir);
    expect(run.status, run.stdout + run.stderr).toBe(0);
    const data = (JSON.parse(run.stdout) as { data: { file: string; mode: string; report: { counts: { taken: number }; ignored: { scripts: number } } } }).data;
    expect(data.file).toBe('themes/house/theme.pnyx');
    expect(data.mode).toBe('dark');
    expect(data.report.counts.taken).toBeGreaterThan(5);
    expect(data.report.ignored.scripts).toBe(1);
    expect(existsSync(path.join(dir, 'themes/house/assets/gradient-1.svg'))).toBe(true);

    const text = pnyx(['theme', 'import', 'reference/index.html', '--name', 'house2', '--dry-run'], dir);
    expect(text.stdout).toContain('Taken from the page');
    expect(text.stdout).toContain('Not mapped');

    const apply = pnyx(['theme', 'apply', 'themes/house', '--json'], dir);
    expect(apply.status, apply.stdout + apply.stderr).toBe(0);
    const show = pnyx(['theme', 'show', 'themes/house', '--json'], dir);
    expect(show.status, show.stdout + show.stderr).toBe(0);

    const build = pnyx(['build', '--no-lint', '--json', '--quiet'], dir);
    expect(build.status, build.stdout + build.stderr).toBe(0);
    const html = readFileSync(path.join(dir, 'dist/index.html'), 'utf8');
    expect(html).toContain('#0b1020');
    expect(html).toContain('pnx-layer');
    expect(html).not.toContain('document.body.style');
    expect(html).not.toContain('https://');
  });

  it('refuses a screenshot and a page outside the project', () => {
    writeFileSync(path.join(work, 'shot.png'), 'x');
    const png = pnyx(['theme', 'import', 'shot.png', '--json']);
    expect(png.status).not.toBe(0);
    expect(png.stdout).toContain('E_THEME_IMPORT_UNSUPPORTED');
    const out = pnyx(['theme', 'import', '../elsewhere.html', '--json']);
    expect(out.status).not.toBe(0);
    expect(out.stdout).toContain('E_FS_OUTSIDE_ROOT');
  });
});
