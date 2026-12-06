import { parseDeck } from '@pnyx/core';
import { describe, expect, it } from 'vitest';
import type { ServeDeps } from '@pnyx/app';
import { launchArgv, findAgent } from '../../src/wizard/agents';
import { handoffPrompt } from '@pnyx/app';
import type { Launcher } from '../../src/wizard/launcher';
import type { WizardPorts } from '../../src/wizard/node-ports';
import type { Key } from '../../src/wizard/types';
import { makeDeps } from '@pnyx/app/testing';
import { runCli } from '../helpers/host';

const base = makeDeps({}).deps.system;
const system = (
  env: Record<string, string> = {},
  tty = false,
  stdin = '',
): ServeDeps['system'] => ({
  ...base,
  env: (n) => env[n],
  readStdin: () => Promise.resolve(stdin),
  terminal: () => ({ stdinTTY: tty, stdoutTTY: tty, stderrTTY: tty, columns: 80, rows: 40 }),
});

const json = (r: { out: string }) =>
  JSON.parse(r.out) as {
    ok: boolean;
    data: Record<string, unknown>;
    warnings: { code: string; message: string; fix: string }[];
  };
const read = (r: { files: Map<string, Uint8Array> }, path: string): string =>
  new TextDecoder().decode(r.files.get(path));
const deckOf = (r: { files: Map<string, Uint8Array> }, path: string) => {
  const text = read(r, path);
  const parsed = parseDeck(text);
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.error));
  return parsed.value.deck;
};

describe('new with flags only', () => {
  it('writes the answers into deck.md and the hand-over prompt into AGENTS.md', async () => {
    const r = await runCli(
      [
        'new',
        'talk',
        '--title',
        'Q3 review',
        '--request',
        'Twenty minutes about the results with the team.',
        '--look',
        'warm-editorial',
        '--json',
      ],
      { files: {} },
    );
    expect(r.code).toBe(0);
    const deck = deckOf(r, 'talk/deck.md');
    expect(deck.meta).toMatchObject({
      title: 'Q3 review',
      lang: 'en',
      theme: 'warm-editorial',
      brief: { request: 'Twenty minutes about the results with the team.' },
    });
    expect(read(r, 'talk/AGENTS.md')).toContain(handoffPrompt());
    expect(json(r).data).toMatchObject({
      dir: 'talk',
      title: 'Q3 review',
      lang: 'en',
      agent: null,
    });
    expect(json(r).data).not.toHaveProperty('mcp');
    expect((json(r).data.files as { path: string }[]).map((f) => f.path)).toContain(
      'talk/assets/.gitkeep',
    );
  });
  it('keeps several lines of about text and a free-text look, and the deck stays valid', async () => {
    const r = await runCli(
      [
        'new',
        'talk',
        '--request',
        'line one\n\nline three',
        '--look',
        'warm, calm, serif titles',
        '--yes',
        '--json',
      ],
      { files: {} },
    );
    const deck = deckOf(r, 'talk/deck.md');
    expect(deck.meta.brief).toEqual({
      request: 'line one\n\nline three',
      look: 'warm, calm, serif titles',
    });
    expect(deck.meta.theme).toBeUndefined();
    expect(
      (
        await runCli(['validate', 'talk/deck.md', '--json'], {
          files: Object.fromEntries([...r.files].map(([k, v]) => [k, v])),
        })
      ).code,
    ).toBe(0);
  });
  it('reads --request from a file of the project and from stdin', async () => {
    const a = await runCli(['new', 'talk', '--request', '@brief.md', '--yes'], {
      files: { 'brief.md': 'From a file\n' },
    });
    expect(deckOf(a, 'talk/deck.md').meta.brief?.request).toBe('From a file');
    const b = await runCli(['new', 'talk', '--request', '-', '--yes'], {
      files: {},
      deps: { system: system({}, false, 'From stdin\n') },
    });
    expect(deckOf(b, 'talk/deck.md').meta.brief?.request).toBe('From stdin');
    const c = await runCli(['new', 'talk', '--request', '@nope.md', '--yes', '--json'], {
      files: {},
    });
    expect(c.code).not.toBe(0);
    expect((JSON.parse(c.out) as { errors: { code: string }[] }).errors[0]?.code).toBe(
      'E_CLI_NEW_REQUEST_FILE',
    );
    const d = await runCli(['new', 'talk', '--request', '@../out.md', '--yes', '--json'], {
      files: {},
    });
    expect(d.code).toBe(5);
  });
  it('sets the language from the typed text', async () => {
    const r = await runCli(
      [
        'new',
        'talk',
        '--request',
        'Ein Vortrag über die Zahlen und der Plan für das Team',
        '--yes',
      ],
      { files: {} },
    );
    expect(deckOf(r, 'talk/deck.md').meta.lang).toBe('de');
  });
  it('makes the folder from the title, and a new one when it already has files', async () => {
    const a = await runCli(['new', '--title', 'My big talk', '--yes'], { files: {} });
    expect(a.files.has('my-big-talk/deck.md')).toBe(true);
    const b = await runCli(['new', '--title', 'My big talk', '--yes'], {
      files: { 'my-big-talk/x.txt': 'x' },
    });
    expect(b.files.has('my-big-talk-2/deck.md')).toBe(true);
    const c = await runCli(['new', '--yes'], { files: {} });
    expect(c.files.has('my-talk/deck.md')).toBe(true);
  });
  it('starts from the short deck, and from the longer one with --template talk', async () => {
    const short = await runCli(['new', 'a', '--yes'], { files: {} });
    expect(deckOf(short, 'a/deck.md').slides).toHaveLength(2);
    const long = await runCli(['new', 'a', '--template', 'talk', '--yes'], { files: {} });
    expect(deckOf(long, 'a/deck.md').slides.length).toBeGreaterThan(2);
  });
  it('uses a saved template as the look', async () => {
    const tpl =
      'pnyx: template\nv: 1\nname: workshop\ntitle: Workshop\ndeck: deck.md\nvariables: []\n';
    const files = { 'templates/workshop/template.pnyx': tpl, 'templates/workshop/deck.md': VALID };
    const r = await runCli(['new', 'a', '--look', 'workshop', '--yes', '--json'], { files });
    expect(r.code).toBe(0);
    expect(json(r).data).toMatchObject({
      template: 'workshop',
      look: { kind: 'template', value: 'workshop' },
    });
  });
  it('rejects an unknown agent and an unknown --theme', async () => {
    const a = await runCli(['new', 'a', '--agent', 'nobody', '--yes', '--json'], { files: {} });
    expect(a.code).toBe(2);
    const b = await runCli(['new', 'a', '--theme', 'nope', '--yes', '--json'], { files: {} });
    expect((JSON.parse(b.out) as { errors: { code: string }[] }).errors[0]?.code).toBe(
      'E_CLI_THEME_NOT_FOUND',
    );
  });
  it('does not overwrite files', async () => {
    const r = await runCli(['new', 'talk', '--yes', '--json'], { files: { 'talk/deck.md': 'x' } });
    expect((JSON.parse(r.out) as { errors: { code: string }[] }).errors[0]?.code).toBe(
      'E_FS_EXISTS',
    );
  });
});

const VALID = `---
title: Workshop
lang: en
---

::: title
id: opening
title: Workshop
:::
`;

describe('the hand-over', () => {
  it('writes no .mcp.json, and with --agent gives the exact command as one argument', async () => {
    const r = await runCli(['new', 'talk', '--agent', 'claude', '--json'], { files: {} });
    expect(r.files.has('talk/.mcp.json')).toBe(false);
    const d = json(r).data;
    expect(d).toMatchObject({ agent: 'claude-code' });
    expect(d.handoff).toEqual({
      command: ['claude', handoffPrompt()],
      prompt: handoffPrompt(),
      launched: false,
    });
    expect(d.files).not.toContain('talk/.mcp.json');
  });
  it('prints only the prompt for the agents whose syntax is not verified', async () => {
    const r = await runCli(['new', 'talk', '--agent', 'hermes', '--yes'], { files: {} });
    expect(r.out).toContain('hermes');
    expect(r.out).toContain(handoffPrompt());
  });
  it('prints the exact command in the human Next block', async () => {
    const r = await runCli(['new', 'talk', '--agent', 'gemini', '--yes'], { files: {} });
    expect(r.out).toContain('Created talk');
    expect(r.out).toContain('cd talk');
    expect(r.out).toContain(`gemini -i '${handoffPrompt()}'`);
    expect(r.out).not.toContain('Handing over');
  });
  it('without an agent prints a prompt for any agent and the init hint', async () => {
    const r = await runCli(['new', 'talk', '--yes'], { files: {} });
    expect(r.out).toContain('Open this folder in your coding agent and say:');
    // The prompt wraps at 80 columns, so compare the words.
    expect(r.out.replace(/\s+/g, ' ')).toContain(handoffPrompt());
    expect(r.out).toContain('Not connected to an agent yet? Run pnyx init once.');
    expect(r.out).not.toContain('Copied to the clipboard');
  });
});

describe('human output without a terminal', () => {
  it('lists the files and the next step', async () => {
    const r = await runCli(['new', 'my-talk', '--yes'], { files: {} });
    const lines = r.out.split('\n');
    expect(lines[0]).toBe('  Created my-talk');
    expect(r.out).toMatch(/✓ deck\.md\s+the deck/);
    expect(r.out).toMatch(/✓ assets\/\s+images and media/);
    expect(r.out).toContain('Next');
    expect(r.out).toContain('Open this folder in your coding agent');
    expect(r.out).toContain('Present something good.');
    expect(r.out).not.toContain('\u001b');
    expect(r.err).toBe('');
  });
});

/** Wizard ports with scripted keys, and a launcher that only records. */
function fakePorts(keys: Key[], clipboard?: { copied: string[]; works: boolean }) {
  const launched: { argv: readonly string[]; cwd: string }[] = [];
  const writes: string[] = [];
  let started = 0;
  const launcher: Launcher = {
    launch: (argv, cwd) => {
      launched.push({ argv, cwd });
      return Promise.resolve({ code: 0 });
    },
  };
  const ports: WizardPorts = {
    platform: 'linux',
    launcher,
    clipboard: {
      copy: (text) => {
        clipboard?.copied.push(text);
        return Promise.resolve(clipboard?.works === true);
      },
    },
    dirState: () => 'missing',
    io: {
      write: (t) => void writes.push(t),
      size: () => ({ columns: 80, rows: 40 }),
      readKeys: (onKey) => {
        started++;
        void (async () => {
          for (const k of keys) {
            await Promise.resolve();
            onKey(k, false);
          }
        })();
        return () => undefined;
      },
      onResize: () => () => undefined,
      editExternally: (t) => t,
      sleep: () => Promise.resolve(),
    },
  };
  return { ports, launched, writes, started: () => started };
}
const NAMED = ['return', 'down', 'up', 'escape'];
const keysOf = (...parts: string[]): Key[] =>
  parts.flatMap((p) =>
    NAMED.includes(p) ? [{ name: p, ch: '' }] : Array.from(p).map((ch) => ({ name: ch, ch })),
  );

describe('the wizard on a terminal', () => {
  const tty = (env: Record<string, string> = {}) => ({ system: system(env, true) });

  const answers = keysOf('Q3 review', 'return', 'About Q3.', 'return', 'down', 'down', 'return');

  it('asks three questions, creates the folder and copies the prompt to the clipboard', async () => {
    const clip = { copied: [] as string[], works: true };
    const fake = fakePorts([...answers, ...keysOf('return')], clip);
    const r = await runCli(['new'], { files: {}, deps: { ...tty(), wizard: fake.ports } });
    expect(r.err).toBe('');
    expect(r.code).toBe(0);
    const deck = deckOf(r, 'q3-review/deck.md');
    expect(deck.meta).toMatchObject({
      title: 'Q3 review',
      theme: 'clean-light',
      brief: { request: 'About Q3.' },
    });
    expect(r.files.has('q3-review/.mcp.json')).toBe(false);
    expect(fake.launched).toHaveLength(0);
    expect(clip.copied).toEqual([handoffPrompt()]);
    const screen = fake.writes.join('');
    expect(screen).toContain('3/3');
    expect(screen).not.toContain('4/4');
    expect(screen).not.toContain('Who should build it?');
    expect(screen).toContain('Ready when you are');
    expect(screen).toContain('Open this folder in your coding agent and say:');
    expect(screen).toContain('Copied to the clipboard.');
    expect(screen).toContain('Present something good.');
  });
  it('says nothing about the clipboard when there is no tool', async () => {
    const fake = fakePorts([...answers, ...keysOf('return')], { copied: [], works: false });
    await runCli(['new'], { files: {}, deps: { ...tty(), wizard: fake.ports } });
    expect(fake.writes.join('')).not.toContain('Copied to the clipboard');
  });
  it('starts the agent from --agent in the new folder and does not copy the prompt', async () => {
    const clip = { copied: [] as string[], works: true };
    const fake = fakePorts([...answers, ...keysOf('return')], clip);
    const r = await runCli(['new', '--agent', 'claude'], {
      files: {},
      deps: { ...tty(), wizard: fake.ports },
    });
    expect(r.code).toBe(0);
    const argv = launchArgv(findAgent('claude')!, handoffPrompt());
    expect(fake.launched).toHaveLength(1);
    expect(fake.launched[0]?.argv).toEqual(argv);
    expect(fake.launched[0]?.argv).toHaveLength(2);
    expect(fake.launched[0]?.cwd).toContain('q3-review');
    expect(clip.copied).toEqual([]);
    expect(fake.writes.join('')).toContain('Handing over to Claude Code');
  });
  it('does not start the agent with --no-launch and prints the command instead', async () => {
    const fake = fakePorts(keysOf('return', 'return', 'return', 'return'));
    const r = await runCli(['new', 'talk', '--agent', 'claude', '--no-launch'], {
      files: {},
      deps: { ...tty(), wizard: fake.ports },
    });
    expect(r.code).toBe(0);
    expect(fake.launched).toHaveLength(0);
    expect(fake.writes.join('')).toContain(`claude '${handoffPrompt()}'`);
  });
  it('cancels with Ctrl+C: exit 130 and nothing is written', async () => {
    const fake = fakePorts([{ name: 'c', ctrl: true, ch: '' }]);
    const r = await runCli(['new', 'talk'], { files: {}, deps: { ...tty(), wizard: fake.ports } });
    expect(r.code).toBe(130);
    expect([...r.files.keys()]).toEqual([]);
    expect(fake.writes.join('')).toContain('Cancelled, nothing was written.');
  });
  it.each([
    ['an agent session', { CLAUDECODE: '1' }, []],
    ['CI', { CI: 'true' }, []],
    ['--yes', {}, ['--yes']],
    ['--no-input', {}, ['--no-input']],
    ['--json', {}, ['--json']],
  ])('never asks and never launches in %s', async (_n, env, extra) => {
    const clip = { copied: [] as string[], works: true };
    const fake = fakePorts(keysOf('return'), clip);
    const r = await runCli(['new', 'talk', '--agent', 'claude', ...extra], {
      files: {},
      deps: { ...tty(env), wizard: fake.ports },
    });
    expect(r.code).toBe(0);
    expect(fake.started()).toBe(0);
    expect(fake.launched).toHaveLength(0);
    expect(clip.copied).toEqual([]);
    expect(r.files.has('talk/deck.md')).toBe(true);
  });
  it('lists the flags for the answers it did not get, in the warnings', async () => {
    const r = await runCli(['new', 'talk', '--json'], {
      files: {},
      deps: { system: system({ CI: '1' }) },
    });
    const w = json(r).warnings[0];
    expect(w?.code).toBe('E_CLI_NEW_DEFAULTS');
    expect(w?.message).toContain('title, request, look');
    expect(w?.fix).toContain('--title, --request, --look');
    const yes = await runCli(['new', 'talk', '--yes', '--json'], {
      files: {},
      deps: { system: system({ CI: '1' }) },
    });
    expect(json(yes).warnings).toEqual([]);
  });
  it('shows no banner without the wizard ports and none in an agent session', async () => {
    const fake = fakePorts([]);
    const r = await runCli(['new', 'talk', '--yes'], {
      files: {},
      deps: { ...tty({ CLAUDECODE: '1' }), wizard: fake.ports },
    });
    expect(fake.writes.join('')).toBe('');
    expect(r.code).toBe(0);
  });
});
