import { describe, expect, it } from 'vitest';
import { runCli } from '../helpers/host';

const text = (bytes: Uint8Array | undefined): string => new TextDecoder().decode(bytes);

describe('stage flags', () => {
  it('builds a fill deck with --aspect fill', async () => {
    const r = await runCli(['build', '--aspect', 'fill', '--no-lint', '--json', '--quiet']);
    expect(r.code).toBe(0);
    expect(text(r.files.get('dist/index.html'))).toContain('data-aspect="fill"');
  });

  it('fills the browser without the flag, and keeps a fixed frame on request', async () => {
    const r = await runCli(['build', '--no-lint', '--json', '--quiet']);
    expect(text(r.files.get('dist/index.html'))).toContain('data-aspect="fill"');
    const old = await runCli(['build', '--aspect', '4:3', '--no-lint', '--json', '--quiet']);
    expect(text(old.files.get('dist/index.html'))).toContain('data-aspect="4:3"');
  });

  it('reads the shape from the config, and the flag wins over it', async () => {
    const config = 'aspect: "16:10"\n';
    const r = await runCli(['build', '--no-lint', '--json', '--quiet'], { config });
    expect(text(r.files.get('dist/index.html'))).toContain('data-aspect="16:10"');
    const f = await runCli(['build', '--aspect', 'fill', '--no-lint', '--json', '--quiet'], {
      config,
    });
    expect(text(f.files.get('dist/index.html'))).toContain('data-aspect="fill"');
  });

  it.each([
    ['build', '--aspect', '5:4'],
    ['build', '--aspect', 'fill;}body{'],
    ['export', 'pdf', '--size', '1920'],
    ['export', 'png', '--size', '99999,1080'],
    ['export', 'png', '--size', '0,1080'],
  ])('refuses %s %s %s before any work', async (...argv) => {
    const r = await runCli([...argv, '--json']);
    expect(r.code).not.toBe(0);
    expect(JSON.parse(r.out)).toMatchObject({ errors: [{ code: 'E_CLI_USAGE_BAD_VALUE' }] });
  });

  it('offers --aspect on the commands that render and --size on the exports only', async () => {
    expect((await runCli(['build', '--help'])).out).toContain('--aspect <shape>');
    expect((await runCli(['export', 'png', '--help'])).out).toContain('--size <w,h>');
    expect((await runCli(['build', '--help'])).out).not.toContain('--size');
  });
});
