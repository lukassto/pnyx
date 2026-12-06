import { PassThrough } from 'node:stream';
import { describe, expect, it } from 'vitest';
import { createRegistry } from '../../src/adapters/registry';
import { createTerminal } from '../../src/adapters/terminal';
import { readVersion } from '../../src/adapters/version';

const answer =
  (body: string, status = 200) =>
  () =>
    Promise.resolve(new Response(body, { status }));

describe('registry adapter', () => {
  it('reads the dist-tags of a package and encodes the scope slash', async () => {
    let seen = '';
    const reg = createRegistry((url) => {
      seen = url;
      return Promise.resolve(new Response('{"dist-tags":{"latest":"1.2.3"}}'));
    });
    const res = await reg.package('@pnyx/cli');
    expect(res).toEqual({ ok: true, value: { tags: { latest: '1.2.3' } } });
    expect(seen).toContain('@pnyx%2fcli');
    const none = await createRegistry(answer('{}')).package('x');
    expect(none).toEqual({ ok: true, value: { tags: {} } });
  });
  it('turns HTTP errors, bad JSON, huge answers and network errors into a failure value', async () => {
    const code = (r: { ok: boolean; error?: readonly { code: string }[] }) => r.error?.[0]?.code;
    expect(code(await createRegistry(answer('', 500)).text('https://x'))).toBe(
      'E_CLI_UPDATE_FAILED',
    );
    expect(code(await createRegistry(answer('nope')).package('x'))).toBe('E_CLI_UPDATE_FAILED');
    expect(code(await createRegistry(answer('x'.repeat(5_000_000))).text('https://x'))).toBe(
      'E_CLI_UPDATE_FAILED',
    );
    const down = createRegistry(() => Promise.reject(new Error('offline')));
    expect(code(await down.text('https://x'))).toBe('E_CLI_UPDATE_FAILED');
    // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors -- the adapter must cope with a rejection that is not an Error
    const odd = createRegistry(() => Promise.reject('plain'));
    expect(code(await odd.text('https://x'))).toBe('E_CLI_UPDATE_FAILED');
  });
});

describe('terminal adapter', () => {
  const streams = (isTTY: boolean) => {
    const input = Object.assign(new PassThrough(), { isTTY });
    const output = Object.assign(new PassThrough(), { isTTY });
    return { input, output };
  };
  it('answers no without a terminal', async () => {
    expect(await createTerminal(streams(false)).confirm('Go?')).toBe(false);
  });
  it('reads yes and no on a terminal', async () => {
    const yes = streams(true);
    const asked = createTerminal(yes).confirm('Go?');
    yes.input.write('y\n');
    expect(await asked).toBe(true);
    const no = streams(true);
    const refused = createTerminal(no).confirm('Go?');
    no.input.write('\n');
    expect(await refused).toBe(false);
  });
});

describe('version helpers', () => {
  it('reads the package version', async () => {
    expect(await readVersion()).toMatch(/^\d+\.\d+\.\d+/);
  });
});
