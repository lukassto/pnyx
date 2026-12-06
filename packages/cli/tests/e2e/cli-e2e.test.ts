import { spawn, spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { chromium } from 'playwright-core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const pkg = path.resolve(import.meta.dirname, '../..');
const bin = path.join(pkg, 'dist/bin.js');
let work = '';
const pnyx = (args: string[], cwd = work) =>
  spawnSync(process.execPath, [bin, ...args], { cwd, encoding: 'utf8' });
const json = (r: { stdout: string }): unknown => JSON.parse(r.stdout);
/** The template keeps sample sentences, which `build` refuses on purpose: write real ones, as a person would. */
const writeRealText = (dir: string): void => {
  const file = path.join(dir, 'deck.md');
  writeFileSync(
    file,
    readFileSync(file, 'utf8')
      .replace('The one thing to remember goes here.', 'A good talk leaves one idea behind.')
      .replace('Explain the first idea in one line.', 'Start with the point to keep.')
      .replace('Explain the second idea in one line.', 'Show one piece of evidence.')
      .replace('Explain the third idea in one line.', 'End with the next step.'),
  );
};

beforeAll(() => {
  // The real path, because the CLI sees the real path of its working folder (macOS /var is a link).
  work = realpathSync(mkdtempSync(path.join(tmpdir(), 'pnyx-e2e-')));
});
afterAll(async () => {
  const { rm } = await import('node:fs/promises');
  await rm(work, { recursive: true, force: true });
});

describe('new, validate, build on the built package', () => {
  it('builds a fresh default deck without editing it', () => {
    const init = pnyx(['new', 'fresh', '--yes', '--no-launch', '--title', 'Fresh', '--json']);
    expect(init.status, init.stdout + init.stderr).toBe(0);
    const dir = path.join(work, 'fresh');
    const validate = pnyx(['validate', '--json'], dir);
    expect(validate.status, validate.stdout + validate.stderr).toBe(0);
    expect((json(validate) as { warnings: unknown[] }).warnings).toEqual([]);
    const build = pnyx(['build', '--json', '--quiet'], dir);
    expect(build.status, build.stdout + build.stderr).toBe(0);
    expect(existsSync(path.join(dir, 'dist/index.html'))).toBe(true);
  });

  it('goes from nothing to a deck folder', () => {
    const init = pnyx(['new', 'talk', '--template', 'talk', '--title', 'E2E deck', '--json']);
    expect(init.status).toBe(0);
    const dir = path.join(work, 'talk');
    expect(readdirSync(dir).sort()).toEqual([
      '.gitignore',
      'AGENTS.md',
      'assets',
      'deck.md',
      'pnyx.config.yaml',
    ]);

    const validate = pnyx(['validate', '--json'], dir);
    expect(validate.status).toBe(0);
    expect((json(validate) as { data: { slides: unknown[] } }).data.slides).toHaveLength(5);

    writeRealText(dir);
    const build = pnyx(['build', '--json', '--quiet'], dir);
    expect(build.status, build.stdout + build.stderr).toBe(0);
    // The browser lint runs when @pnyx/lint and Chromium are present, the gate is skipped otherwise.
    expect(['passed', 'unavailable']).toContain(
      (json(build) as { data: { lint: string } }).data.lint,
    );
    for (const f of [
      'index.html',
      'notes.html',
      'assets/deck.css',
      'assets/deck.js',
      'assets/notes.js',
    ])
      expect(existsSync(path.join(dir, 'dist', f))).toBe(true);
    const html = readFileSync(path.join(dir, 'dist/index.html'), 'utf8');
    expect(html).toContain('Content-Security-Policy');
    expect(html).not.toMatch(/(?:src|href)="https?:/);
  });

  it('builds one self-contained page per file with --single-file', () => {
    const dir = path.join(work, 'talk');
    expect(pnyx(['build', '--single-file', '-o', 'single', '--quiet'], dir).status).toBe(0);
    expect(readdirSync(path.join(dir, 'single')).sort()).toEqual(['index.html', 'notes.html']);
    expect(statSync(path.join(dir, 'single/index.html')).size).toBeGreaterThan(100_000);
  });

  it('works from a subfolder through the config file and refuses to leave the project', () => {
    const dir = path.join(work, 'talk');
    const sub = path.join(dir, 'assets');
    expect(pnyx(['validate', '--json'], sub).status).toBe(0);
    expect(pnyx(['validate', '--cwd', 'talk', '--json'], work).status).toBe(0);
    const escape = pnyx(['build', '-o', '../../outside', '--json'], dir);
    expect(escape.status).toBe(5);
    expect((json(escape) as { errors: { code: string }[] }).errors[0]?.code).toBe(
      'E_FS_OUTSIDE_ROOT',
    );
    expect(existsSync(path.join(work, 'outside'))).toBe(false);
  });

  it('refuses a deck with an unknown field and names slide and field', () => {
    const dir = path.join(work, 'bad');
    pnyx(['new', dir, '--template', 'talk', '--json']);
    const file = path.join(dir, 'deck.md');
    writeFileSync(
      file,
      readFileSync(file, 'utf8').replace(
        'text: The one thing to remember goes here.',
        'text: Hi\nbogus: 1',
      ),
    );
    const r = pnyx(['validate', '--json'], dir);
    expect(r.status).toBe(3);
    expect(
      (json(r) as { errors: { code: string; slide: number; path: string }[] }).errors[0],
    ).toMatchObject({ code: 'E_SCHEMA_UNKNOWN_FIELD', slide: 3, path: 'bogus' });
  });

  it('prints help and the version', () => {
    expect(pnyx(['--help']).stdout).toContain('Examples');
    expect(pnyx(['--version']).stdout.trim()).toMatch(/^\d+\.\d+\.\d+/);
    expect(pnyx(['doctor', '--json']).status).toBe(0);
  });
});

const freePort = (): Promise<number> =>
  new Promise((resolve) => {
    const s = createServer().listen(0, '127.0.0.1', () => {
      const port = (s.address() as { port: number }).port;
      s.close(() => resolve(port));
    });
  });

describe('serve on the built package', () => {
  // child.kill('SIGINT') ends the process at once on Windows, without running its handlers.
  it.skipIf(process.platform === 'win32')('serves the build on loopback and stops cleanly on SIGINT', async () => {
    const dir = path.join(work, 'talk');
    const port = await freePort();
    const child = spawn(
      process.execPath,
      [bin, 'serve', 'dist', '--port', String(port), '--json'],
      { cwd: dir },
    );
    const first = await new Promise<string>((resolve) =>
      child.stdout.once('data', (d: Buffer) => resolve(d.toString())),
    );
    const info = JSON.parse(first) as { data: { deckUrl: string; clickerUrl?: string } };
    expect(info.data.deckUrl).toMatch(
      new RegExp(`^http://127\\.0\\.0\\.1:${port}/index\\.html#token=[\\w-]+$`),
    );
    expect(info.data.clickerUrl).toBeUndefined();
    const res = await fetch(info.data.deckUrl);
    expect(res.status).toBe(200);
    const closed = new Promise<number | null>((resolve) => child.once('exit', (c) => resolve(c)));
    child.kill('SIGINT');
    expect(await closed).toBe(0);
  });
});

const haveChromium = existsSync(chromium.executablePath());
describe.skipIf(!haveChromium)('browser commands (Playwright)', () => {
  it('renders slides and a contact sheet, then exports a PDF with outline and notes', () => {
    const dir = path.join(work, 'talk');
    const render = pnyx(['render', '--contact-sheet', '--json', '--quiet'], dir);
    expect(render.status).toBe(0);
    expect((json(render) as { data: { files: string[] } }).data.files).toHaveLength(5);
    expect(statSync(path.join(dir, 'shots/contact-sheet.png')).size).toBeGreaterThan(5000);
    const pdf = pnyx(['export', 'pdf', '--outline', '--notes', '--json', '--quiet'], dir);
    expect(pdf.status).toBe(0);
    expect((json(pdf) as { data: { pageCount: number } }).data.pageCount).toBe(5);
    expect(readFileSync(path.join(dir, 'dist/deck.pdf')).subarray(0, 5).toString()).toBe('%PDF-');
  });
});

describe('the showcase example (layout, component, icon, custom.css, theme pack)', () => {
  const copy = (name: string): string => {
    const dir = path.join(work, name);
    cpSync(path.resolve(pkg, '../../examples/showcase'), dir, { recursive: true });
    return dir;
  };

  it('builds with the project files and keeps the build next to the deck', () => {
    const dir = copy('showcase');
    // The lint gate is a separate check here: this test is about reading the project files.
    const r = pnyx(['build', 'showcase', '--no-lint', '--json', '--quiet'], work);
    expect(r.status, r.stderr).toBe(0);
    const html = readFileSync(path.join(dir, 'dist/index.html'), 'utf8');
    expect(html).toContain('pl-card');
    expect(html).toContain('<svg');
    const css = readFileSync(path.join(dir, 'dist/assets/deck.css'), 'utf8');
    expect(css).toContain('.pnx-stage');
    const data = (json(r) as { data: { output: string } }).data;
    expect(data.output).toBe('showcase/dist');
  });

  it('rejects extended slides in a strict deck and ignores extension files it cannot use', () => {
    const strictShowcase = copy('strict');
    const file = path.join(strictShowcase, 'deck.md');
    writeFileSync(file, readFileSync(file, 'utf8').replace('trust: extended\n', ''));
    const refused = pnyx(['validate', '--json'], strictShowcase);
    expect(refused.status).toBe(3);
    expect((json(refused) as { errors: { code: string }[] }).errors[0]?.code).toBe(
      'E_TRUST_REQUIRED',
    );
    // A strict deck with a custom.css beside it builds, and the build says the file was not used.
    const plain = path.join(work, 'plain');
    pnyx(['new', plain, '--json']);
    cpSync(path.join(strictShowcase, 'custom.css'), path.join(plain, 'custom.css'));
    const r = pnyx(['build', '--no-lint', '--json', '--quiet'], plain);
    expect(r.status, r.stderr).toBe(0);
    expect((json(r) as { warnings: { code: string }[] }).warnings.map((w) => w.code)).toContain(
      'E_TRUST_FILE_IGNORED',
    );
  });

  it('restyles with a theme pack without touching the content', () => {
    const dir = copy('restyle');
    const before = readFileSync(path.join(dir, 'deck.md'), 'utf8');
    const apply = pnyx(['theme', 'apply', 'themes/blueprint/theme.pnyx', '--json'], dir);
    expect(apply.status, apply.stderr).toBe(0);
    const after = readFileSync(path.join(dir, 'deck.md'), 'utf8');
    expect(after.replace('theme: themes/blueprint/theme.pnyx', 'theme: bold-gradient')).toBe(
      before,
    );
    const build = pnyx(['build', '--no-lint', '--json', '--quiet'], dir);
    expect(build.status, build.stderr).toBe(0);
    expect(readFileSync(path.join(dir, 'dist/index.html'), 'utf8')).toContain('blueprint');
  });

  it('lists the project layout and scaffolds a new one that the next build accepts', () => {
    const dir = copy('scaffold');
    const list = pnyx(['layout', 'list', '--json'], dir);
    const layouts = (
      json(list) as { data: { layouts: { type: string; source: string; fields: string[] }[] } }
    ).data.layouts;
    expect(layouts.find((l) => l.type === 'pillars')).toMatchObject({
      source: 'project',
      fields: ['heading', 'intro', 'pillars'],
    });
    expect(pnyx(['layout', 'new', 'big-number', '--json'], dir).status).toBe(0);
    expect(pnyx(['component', 'new', 'badge', '--json'], dir).status).toBe(0);
    expect(
      pnyx(['icons', 'add', 'icons/orbit.svg', '--name', 'orbit-two', '--json'], dir).status,
    ).toBe(0);
    expect(pnyx(['build', '--no-lint', '--quiet'], dir).status).toBe(0);
  });
});
