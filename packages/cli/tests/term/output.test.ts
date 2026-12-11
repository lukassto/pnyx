import { describe, expect, it } from 'vitest';
import { memoryFs, VALID_DECK } from '@pnyx/app/testing';
import { runCli } from '../helpers/host';
import { strip, visibleLength } from '../../src/term/style';

const TAGLINE = 'agent-made slide decks, synced speaker page';
const COLOUR = { TERM: 'xterm-256color', COLORTERM: 'truecolor' };
// The reveal redraws the same rows, so the count runs on the static banner.
const STILL = { ...COLOUR, PNYX_ANIMATION: 'false' };
const banners = (text: string): number =>
  strip(text).split(TAGLINE).length - 1 + (strip(text).match(/◆ pnyx \d/g) ?? []).length;

describe('the banner', () => {
  it.each([
    ['pnyx', [], 1],
    ['new', ['new', 'talk', '--yes', '--title', 'T'], 1],
    ['init', ['init', '--dry-run'], 1],
    ['help', ['--help'], 0],
    ['help of a command', ['help', 'new'], 0],
    ['new --help', ['new', '--help'], 0],
    ['build', ['build'], 0],
    ['validate', ['validate'], 0],
    ['doctor', ['doctor'], 0],
    ['new --json', ['new', 'talk', '--yes', '--json'], 0],
    ['new --quiet', ['new', 'talk', '--yes', '--quiet'], 0],
  ] as const)('prints exactly as often as it should: %s', async (_name, argv, count) => {
    const r = await runCli([...argv], {
      files: { 'deck.md': VALID_DECK },
      env: STILL,
      tty: {},
      deps: { userState: memoryFs({}, '/state') },
    });
    expect(banners(r.out + r.err)).toBe(count);
  });

  it('is one header line, not the banner, for the next command of the same session', async () => {
    const state = memoryFs({}, '/state');
    const env = { ...COLOUR, TERM_SESSION_ID: 'tab-1' };
    const first = await runCli([], { env, tty: {}, deps: { userState: state } });
    const second = await runCli(['init', '--dry-run'], {
      env,
      tty: {},
      deps: { userState: state },
    });
    expect(strip(first.out)).toContain(TAGLINE);
    expect(strip(second.out)).not.toContain(TAGLINE);
    expect(strip(second.out)).toMatch(/^ {2}◆ pnyx 9\.9\.9$/m);
  });

  it('never prints without a terminal, in CI or for an agent', async () => {
    for (const env of [COLOUR, { ...COLOUR, CI: 'true' }, { ...COLOUR, CLAUDECODE: '1' }]) {
      const r = await runCli([], { env, ...(env === COLOUR ? {} : { tty: {} }) });
      expect(banners(r.out + r.err)).toBe(0);
    }
  });
});

describe('output on a terminal', () => {
  it('shows a result line and a fix block, with no escape codes once colour is off', async () => {
    const ok = await runCli(['validate'], { env: { NO_COLOR: '1' }, tty: {} });
    expect(ok.out).toMatch(/^✓ deck\.md is valid: 2 slides, 0 warnings$/m);
    expect(ok.out + ok.err).not.toContain('\u001b[3');
    const bad = await runCli(['build', 'nope.md'], { env: { NO_COLOR: '1' }, tty: {} });
    expect(strip(bad.err).split('\n').slice(0, 3)).toEqual([
      '✗ The file or folder "nope.md" does not exist.',
      '  E_FS_NOT_FOUND',
      '  ➜ Check the path. Paths are relative to the project folder.',
    ]);
  });

  it('uses only ASCII with --ascii', async () => {
    const r = await runCli(['build', 'nope.md', '--ascii'], { env: COLOUR, tty: {} });
    expect(strip(r.err)).toMatch(/^x The file/);
    expect(strip(r.err)).toMatch(/^[\x20-\x7e\n]*$/);
  });

  it('keeps every line inside a narrow terminal', async () => {
    const long = `${'very-long-folder-name/'.repeat(6)}deck.md`;
    const r = await runCli(['build', long], { env: COLOUR, tty: { columns: 40 } });
    for (const line of r.err.split('\n')) expect(visibleLength(line), line).toBeLessThanOrEqual(40);
  });

  it('leaves --json, the plain lines and the exit codes as they are', async () => {
    for (const argv of [['validate', '--json'], ['build', 'nope.md', '--json'], ['validate']]) {
      const plain = await runCli(argv);
      const tty = await runCli(argv, { env: COLOUR, tty: { stdoutTTY: false, stderrTTY: false } });
      expect(tty.out).toBe(plain.out);
      // The real log port prints its plain step lines, the fake of the plain run records them.
      expect(tty.err.replace(/^pnyx .*\n/gm, '')).toBe(plain.err);
      expect(tty.code).toBe(plain.code);
      expect(plain.out + plain.err).not.toContain('\u001b');
    }
    const json = await runCli(['validate', '--json'], { env: COLOUR, tty: {} });
    expect(json.out).toBe((await runCli(['validate', '--json'])).out);
  });
});
