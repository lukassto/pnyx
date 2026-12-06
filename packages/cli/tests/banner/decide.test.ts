import { describe, expect, it } from 'vitest';
import { decideBanner } from '../../src/banner/decide';
import type { BannerInput } from '../../src/banner/decide';
import { fullWidth } from '../../src/banner/render';
import { detectGround, detectProfile } from '../../src/banner/profile';

const input = (env: Record<string, string> = {}, over: Partial<BannerInput> = {}): BannerInput => ({
  env: (n) => env[n],
  terminal: { stdinTTY: true, stdoutTTY: true, stderrTTY: true, columns: 100, rows: 40 },
  flags: { json: false, quiet: false, noBanner: false },
  agentSession: false,
  firstRun: true,
  ...over,
});
const COLOUR = { TERM: 'xterm-256color', COLORTERM: 'truecolor' };
const flags = (f: Partial<BannerInput['flags']>): BannerInput['flags'] => ({
  json: false,
  quiet: false,
  noBanner: false,
  ...f,
});

describe('decideBanner', () => {
  it.each([
    ['first run in a capable terminal', COLOUR, {}, true, true, 'truecolor'],
    ['later runs print it static', COLOUR, { firstRun: false }, true, false, 'truecolor'],
    [
      'NO_COLOR removes colour, not the banner',
      { ...COLOUR, NO_COLOR: '1' },
      {},
      true,
      false,
      'mono',
    ],
    ['an empty NO_COLOR is ignored', { ...COLOUR, NO_COLOR: '' }, {}, true, true, 'truecolor'],
    ['--json', COLOUR, { flags: flags({ json: true }) }, false, false, 'truecolor'],
    ['--quiet', COLOUR, { flags: flags({ quiet: true }) }, false, false, 'truecolor'],
    ['--no-banner', COLOUR, { flags: flags({ noBanner: true }) }, false, false, 'truecolor'],
    ['PNYX_BANNER=false', { ...COLOUR, PNYX_BANNER: 'false' }, {}, false, false, 'truecolor'],
    ['agent session', COLOUR, { agentSession: true }, false, false, 'truecolor'],
    ['CI', { ...COLOUR, CI: 'true' }, {}, false, false, 'truecolor'],
    ['TERM=dumb', { TERM: 'dumb' }, {}, false, false, 'mono'],
  ] as const)('%s', (_name, env, over, show, animate, profile) => {
    const plan = decideBanner(input({ ...env }, { ...over }));
    expect([plan.show, plan.animate, plan.profile]).toEqual([show, animate, profile]);
  });

  it('skips a piped stdout, even with forced colour', () => {
    const terminal = { stdinTTY: true, stdoutTTY: false, stderrTTY: true, columns: 100, rows: 40 };
    const plan = decideBanner(input({ ...COLOUR, FORCE_COLOR: '1' }, { terminal }));
    expect(plan).toMatchObject({ show: false, animate: false });
  });

  it('prints a narrow terminal compact and static', () => {
    const terminal = { stdinTTY: true, stdoutTTY: true, stderrTTY: true, columns: 50, rows: 40 };
    expect(decideBanner(input(COLOUR, { terminal }))).toMatchObject({
      show: true,
      compact: true,
      animate: false,
    });
  });

  it('switches to the compact banner as soon as the full one would wrap', () => {
    const at = (columns: number) =>
      decideBanner(
        input(COLOUR, {
          terminal: { stdinTTY: true, stdoutTTY: true, stderrTTY: true, columns, rows: 40 },
        }),
      ).compact;
    expect(at(fullWidth())).toBe(true);
    expect(at(fullWidth() + 1)).toBe(false);
    expect(at(40)).toBe(true);
  });

  it('does not animate in a short terminal', () => {
    const terminal = { stdinTTY: true, stdoutTTY: true, stderrTTY: true, columns: 100, rows: 20 };
    expect(decideBanner(input(COLOUR, { terminal })).animate).toBe(false);
  });
});

describe('profile and ground', () => {
  const env = (e: Record<string, string>) => (n: string) => e[n];
  it('walks the ladder', () => {
    expect(detectProfile(env({ COLORTERM: '24bit' }), true)).toBe('truecolor');
    expect(detectProfile(env({ TERM: 'xterm-256color' }), true)).toBe('256');
    expect(detectProfile(env({ TERM: 'xterm' }), true)).toBe('16');
    expect(detectProfile(env({ TERM: 'xterm' }), false)).toBe('mono');
  });
  it('lets FORCE_COLOR and CLICOLOR_FORCE force colour off a terminal, but not 0', () => {
    expect(detectProfile(env({ FORCE_COLOR: '1' }), false)).toBe('16');
    expect(detectProfile(env({ CLICOLOR_FORCE: '1', TERM: 'xterm-256color' }), false)).toBe('256');
    expect(detectProfile(env({ FORCE_COLOR: '0' }), false)).toBe('mono');
    expect(detectProfile(env({ FORCE_COLOR: '1', NO_COLOR: '1' }), false)).toBe('mono');
    expect(detectProfile(env({ FORCE_COLOR: '1', TERM: 'dumb' }), true)).toBe('mono');
  });
  it('reads a light ground from COLORFGBG only', () => {
    expect(detectGround(env({ COLORFGBG: '0;15' }))).toBe('light');
    expect(detectGround(env({ COLORFGBG: '15;0' }))).toBe('dark');
    expect(detectGround(env({}))).toBe('dark');
  });
});
