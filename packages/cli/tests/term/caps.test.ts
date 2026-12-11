import { describe, expect, it } from 'vitest';
import {
  detectCaps,
  detectLinks,
  detectProfile,
  detectUnicode,
  detectGround,
} from '../../src/term/caps';

const env = (e: Record<string, string>) => (n: string) => e[n];
const TTY = { stdinTTY: true, stdoutTTY: true, stderrTTY: true, columns: 100, rows: 40 };
const caps = (e: Record<string, string>, over = {}) =>
  detectCaps({
    env: env(e),
    platform: 'darwin',
    terminal: TTY,
    color: undefined,
    ascii: false,
    noAnimation: false,
    ...over,
  });

describe('colour profile', () => {
  it('walks the ladder and reads FORCE_COLOR levels', () => {
    expect(detectProfile(env({ COLORTERM: '24bit' }), true)).toBe('truecolor');
    expect(detectProfile(env({ TERM: 'xterm-256color' }), true)).toBe('256');
    expect(detectProfile(env({ TERM: 'xterm' }), true)).toBe('16');
    expect(detectProfile(env({ TERM: 'xterm' }), false)).toBe('mono');
    expect(detectProfile(env({ FORCE_COLOR: '3' }), false)).toBe('truecolor');
    expect(detectProfile(env({ FORCE_COLOR: '2' }), false)).toBe('256');
    expect(detectProfile(env({ FORCE_COLOR: '1' }), false)).toBe('16');
  });
  it('lets NO_COLOR and TERM=dumb win over a forced colour, and the flags over both', () => {
    expect(detectProfile(env({ FORCE_COLOR: '0' }), false)).toBe('mono');
    expect(detectProfile(env({ FORCE_COLOR: '1', NO_COLOR: '1' }), false)).toBe('mono');
    expect(detectProfile(env({ FORCE_COLOR: '1', TERM: 'dumb' }), true)).toBe('mono');
    expect(detectProfile(env({ NO_COLOR: '1' }), false, true)).toBe('16');
    expect(detectProfile(env({ COLORTERM: 'truecolor' }), true, false)).toBe('mono');
  });
  it('reads a light ground from COLORFGBG only', () => {
    expect(detectGround(env({ COLORFGBG: '0;15' }))).toBe('light');
    expect(detectGround(env({}))).toBe('dark');
  });
});

describe('unicode, links, animation and keys', () => {
  it('uses ASCII when asked, on the Linux console, in a non-UTF-8 locale and in a classic Windows console', () => {
    expect(detectUnicode(env({}), 'darwin', false)).toBe(true);
    expect(detectUnicode(env({}), 'darwin', true)).toBe(false);
    expect(detectUnicode(env({ PNYX_ASCII: 'true' }), 'darwin', false)).toBe(false);
    expect(detectUnicode(env({ TERM: 'linux' }), 'linux', false)).toBe(false);
    expect(detectUnicode(env({ LANG: 'C' }), 'linux', false)).toBe(false);
    expect(detectUnicode(env({ LC_ALL: 'de_DE.UTF-8', LANG: 'C' }), 'linux', false)).toBe(true);
    expect(detectUnicode(env({}), 'win32', false)).toBe(false);
    expect(detectUnicode(env({ WT_SESSION: 'x' }), 'win32', false)).toBe(true);
    expect(detectUnicode(env({ TERM_PROGRAM: 'vscode' }), 'win32', false)).toBe(true);
  });
  it('draws links only in known terminals, never in CI, and FORCE_HYPERLINK decides first', () => {
    expect(detectLinks(env({ TERM_PROGRAM: 'iTerm.app' }), true)).toBe(true);
    expect(detectLinks(env({ TERM_PROGRAM: 'Apple_Terminal' }), true)).toBe(false);
    expect(detectLinks(env({ TERM_PROGRAM: 'iTerm.app' }), false)).toBe(false);
    expect(detectLinks(env({ TERM_PROGRAM: 'vscode', CI: 'true' }), true)).toBe(false);
    expect(detectLinks(env({ FORCE_HYPERLINK: '1' }), false)).toBe(true);
    expect(detectLinks(env({ FORCE_HYPERLINK: '0', WT_SESSION: 'x' }), true)).toBe(false);
  });
  it('animates and reads keys only on a terminal outside CI', () => {
    expect(caps({})).toMatchObject({ animate: true, keys: true });
    expect(caps({ CI: 'true' })).toMatchObject({ animate: false, keys: false });
    expect(caps({ TERM: 'dumb' })).toMatchObject({ animate: false, keys: false });
    expect(caps({}, { noAnimation: true })).toMatchObject({ animate: false, keys: true });
    expect(caps({ PNYX_ANIMATION: 'false' }).animate).toBe(false);
    expect(caps({}, { terminal: { ...TTY, stderrTTY: false } })).toMatchObject({
      animate: false,
      keys: false,
    });
  });
});
