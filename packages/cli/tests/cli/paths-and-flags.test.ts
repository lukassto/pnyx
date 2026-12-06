import { describe, expect, it } from 'vitest';
import { fakeBrowser, fakePdf } from '@pnyx/app/testing';
import { runCli } from '../helpers/host';

describe('every path argument is confined', () => {
  const out = '../outside';
  it.each([
    ['validate', out],
    ['build', out],
    ['build', '-o', out],
    ['dev', out],
    ['dev', '-o', out],
    ['serve', out],
    ['lint', out],
    ['render', out],
    ['render', '-o', out],
    ['export', 'pdf', out],
    ['export', 'pdf', '-o', out],
    ['export', 'png', out],
    ['export', 'png', '-o', out],
    ['export', 'notes', out],
    ['export', 'notes', '-o', out],
    ['export', 'script', out],
    ['export', 'script', '-o', out],
    ['new', out],
    ['template', 'apply', 'talk', out],
    ['template', 'save', 'x', out],
    ['theme', 'apply', 'mono-bw', out],
    ['icons', 'add', out],
  ])('%s', async (...argv) => {
    const { port } = fakeBrowser();
    const r = await runCli([...argv, '--json'], { deps: { browser: port, pdf: fakePdf().port } });
    expect(r.code).toBe(5);
    expect(JSON.parse(r.out)).toMatchObject({ errors: [{ code: 'E_FS_OUTSIDE_ROOT' }] });
  });
  it('a bad --port is a usage error', async () => {
    for (const cmd of ['dev', 'serve']) expect((await runCli([cmd, '--port', '0'])).code).toBe(2);
  });
});

describe('global flags and settings', () => {
  it('--no-color and --quiet are accepted', async () => {
    const r = await runCli(['build', '--no-lint', '--no-color', '-q']);
    expect(r.code).toBe(0);
    expect(r.err).toBe('');
  });
  it('PNYX_JSON switches to JSON output', async () => {
    const r = await runCli(['validate'], { env: { PNYX_JSON: '1' } });
    expect(JSON.parse(r.out)).toMatchObject({ ok: true });
  });
  it('settings from config and env reach the commands', async () => {
    const config = 'singleFile: true\nlint: false\noutput: site\n';
    const r = await runCli(['build', '--json'], { config });
    const data = (
      JSON.parse(r.out) as { data: { output: string; lint: string; files: { path: string }[] } }
    ).data;
    expect(data.output).toBe('site');
    expect(data.lint).toBe('off');
    expect(data.files.map((f) => f.path)).toEqual(['index.html', 'notes.html']);
    const env = await runCli(['build', '--json', '--no-lint'], {
      env: { PNYX_SINGLE_FILE: 'true', PNYX_THEME: 'mono-bw' },
    });
    expect((JSON.parse(env.out) as { data: { files: unknown[] } }).data.files).toHaveLength(2);
  });
  it('a theme flag overrides the deck and an unknown theme fails', async () => {
    expect((await runCli(['build', '--no-lint', '--theme', 'warm-editorial', '--json'])).code).toBe(
      0,
    );
    const bad = await runCli(['build', '--no-lint', '--theme', 'nope', '--json']);
    expect(bad.code).toBe(2);
  });
  it('export pdf settings come from the config', async () => {
    const { port } = fakeBrowser();
    const pdf = fakePdf();
    const config = 'export:\n  withSteps: true\n  outline: true\n  notes: true\n';
    const r = await runCli(['export', 'pdf', '--json', '--quiet'], {
      config,
      deps: { browser: port, pdf: pdf.port },
    });
    expect(r.code).toBe(0);
    expect(pdf.annotated).toHaveLength(1);
  });
  it('--config reads an explicit file', async () => {
    const r = await runCli(['validate', '--config', 'x.yaml', '--json'], {
      config: 'deck: deck.md\n',
    });
    expect(r.code).toBe(0);
  });
});
