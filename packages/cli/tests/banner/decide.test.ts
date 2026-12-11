import { describe, expect, it } from 'vitest';
import { memoryFs } from '@pnyx/app/testing';
import { decideBanner } from '../../src/banner/decide';
import type { BannerInput } from '../../src/banner/decide';
import { createSessionMemory, sessionKey } from '../../src/banner/session';
import { detectCaps } from '../../src/term/caps';
import { CLI_DEFAULTS } from '../../src/config/defaults';

const COLOUR = { TERM: 'xterm-256color', COLORTERM: 'truecolor' };
const TTY = { stdinTTY: true, stdoutTTY: true, stderrTTY: true, columns: 100, rows: 40 };
const caps = (env: Record<string, string>, terminal = TTY) =>
  detectCaps({
    env: (n) => env[n],
    platform: 'darwin',
    terminal,
    color: undefined,
    ascii: false,
    noAnimation: false,
  });
const input = (
  env: Record<string, string> = COLOUR,
  over: Partial<BannerInput> = {},
): BannerInput => ({
  env: (n) => env[n],
  caps: caps(env),
  flags: { json: false, quiet: false, noBanner: false },
  agentSession: false,
  shownInRun: false,
  last: undefined,
  session: 'abc',
  now: 1_000_000_000,
  ...over,
});
const flags = { json: false, quiet: false, noBanner: false };

describe('decideBanner', () => {
  it.each([
    ['the first command of a session', COLOUR, {}, 'full', true],
    [
      'NO_COLOR keeps the banner, without colour or reveal',
      { ...COLOUR, NO_COLOR: '1' },
      {},
      'full',
      false,
    ],
    ['--json', COLOUR, { flags: { ...flags, json: true } }, 'none', false],
    ['--quiet', COLOUR, { flags: { ...flags, quiet: true } }, 'none', false],
    ['--no-banner', COLOUR, { flags: { ...flags, noBanner: true } }, 'none', false],
    ['PNYX_BANNER=false', { ...COLOUR, PNYX_BANNER: 'false' }, {}, 'none', false],
    ['an agent session', COLOUR, { agentSession: true }, 'none', false],
    ['CI', { ...COLOUR, CI: 'true' }, {}, 'none', false],
    ['TERM=dumb', { TERM: 'dumb' }, {}, 'none', false],
    ['a second banner in the same run', COLOUR, { shownInRun: true }, 'none', false],
  ] as const)('%s', (_name, env, over, kind, animate) => {
    const plan = decideBanner(input({ ...env }, { ...over }));
    expect([plan.kind, plan.animate]).toEqual([kind, animate]);
  });

  it('skips a piped stdout, even with forced colour', () => {
    const env = { ...COLOUR, FORCE_COLOR: '1' };
    const plan = decideBanner(input(env, { caps: caps(env, { ...TTY, stdoutTTY: false }) }));
    expect(plan.kind).toBe('none');
  });

  it('prints one header line for a later command of the same session', () => {
    const last = { key: 'abc', at: 1_000_000_000 - 60_000 };
    expect(decideBanner(input(COLOUR, { last })).kind).toBe('header');
    expect(decideBanner(input(COLOUR, { last: { ...last, key: 'other' } })).kind).toBe('full');
    const idle = { key: 'abc', at: 1_000_000_000 - CLI_DEFAULTS.banner.sessionIdleMs - 1 };
    expect(decideBanner(input(COLOUR, { last: idle })).kind).toBe('full');
    expect(decideBanner(input({ ...COLOUR, PNYX_BANNER: 'always' }, { last })).kind).toBe('full');
  });

  it('does not animate without Unicode or with --no-animation', () => {
    const ascii = detectCaps({
      env: (n) => (({ ...COLOUR, PNYX_ASCII: '1' }) as Record<string, string>)[n],
      platform: 'darwin',
      terminal: TTY,
      color: undefined,
      ascii: false,
      noAnimation: false,
    });
    expect(decideBanner(input(COLOUR, { caps: ascii })).animate).toBe(false);
    const still = { ...caps(COLOUR), animate: false };
    expect(decideBanner(input(COLOUR, { caps: still }))).toMatchObject({
      kind: 'full',
      animate: false,
    });
  });

  it('keeps every row inside the terminal width', () => {
    const narrow = { ...TTY, columns: 40 };
    expect(decideBanner(input(COLOUR, { caps: caps(COLOUR, narrow) })).columns).toBe(39);
  });
});

describe('session memory', () => {
  it('names the session by a hash of the first terminal session variable', () => {
    const key = sessionKey((n) => (n === 'TERM_SESSION_ID' ? 'w0t0p0:1234' : undefined));
    expect(key).toMatch(/^[0-9a-f]{8}$/);
    expect(key).not.toContain('1234');
    expect(sessionKey(() => undefined)).toBe('');
  });

  it('remembers the last banner in the state folder and ignores a broken record', async () => {
    const fs = memoryFs({}, '/state');
    const memory = createSessionMemory(fs);
    expect(await memory.read()).toBeUndefined();
    await memory.write({ key: 'abc', at: 5 });
    expect(await memory.read()).toEqual({ key: 'abc', at: 5 });
    await fs.writeText(CLI_DEFAULTS.banner.sessionFile, 'not json');
    expect(await memory.read()).toBeUndefined();
  });

  it('works without a state folder and ignores a write that throws', async () => {
    expect(await createSessionMemory(undefined).read()).toBeUndefined();
    await expect(createSessionMemory(undefined).write({ key: '', at: 1 })).resolves.toBeUndefined();
    const fs = { ...memoryFs(), writeText: () => Promise.reject(new Error('read-only')) };
    await expect(createSessionMemory(fs).write({ key: '', at: 1 })).resolves.toBeUndefined();
  });
});
