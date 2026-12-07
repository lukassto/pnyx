import { describe, expect, it } from 'vitest';
import { AGENTS, findAgent, launchArgv } from '../../src/wizard/agents';
import { folderFor, freeDir, slug } from '../../src/wizard/folder';
import { agentFromFlag, lookFromFlag, resultFromFlags } from '../../src/wizard/flags';
import { detectLang } from '../../src/wizard/lang';
import { editorWords, fallbackEditor } from '../../src/wizard/editor';
import { createLauncher } from '../../src/wizard/launcher';
import type { SpawnFn } from '../../src/wizard/launcher';
import { decideMode } from '../../src/wizard/mode';
import { handoffPrompt } from '@pnyx/app';
import { commandLine, quoteArg } from '../../src/wizard/prompt';

const env =
  (o: Record<string, string> = {}) =>
  (n: string) =>
    o[n];

describe('detectLang', () => {
  it.each([
    ['Квартальный обзор продукта', 'ru'],
    ['四半期レビュー', 'ja'],
    ['季度产品评审', 'zh'],
    ['مراجعة المنتج الفصلية', 'ar'],
    ['Ein Vortrag über die Zahlen und der Plan für das Team', 'de'],
    ['Twenty minutes about the roadmap with the team', 'en'],
  ])('%s -> %s', (text, lang) => {
    expect(detectLang(text, env())).toBe(lang);
  });
  it('falls back to LANG, then to English', () => {
    expect(detectLang('Q3', env({ LANG: 'fr_FR.UTF-8' }))).toBe('fr');
    expect(detectLang('Q3', env({ LANG: 'C' }))).toBe('en');
    expect(detectLang('', env())).toBe('en');
  });
  it('lets two German words beat one English word, not one German word', () => {
    expect(detectLang('Zahlen für das Team', env())).toBe('de');
    expect(detectLang('the Zahlen', env())).toBe('en');
  });
});

describe('folder names', () => {
  it('makes a slug from a title', () => {
    expect(slug('Q3 Review & Plan')).toBe('q3-review-and-plan');
    expect(slug('Überblick: Köln')).toBe('uberblick-koln');
    expect(slug('!!!')).toBe('');
    expect(slug('x'.repeat(60)).length).toBe(40);
  });
  it('takes the argument, else the slug, else my-talk', () => {
    expect(folderFor('A talk', 'given')).toBe('given');
    expect(folderFor('A talk', undefined)).toBe('a-talk');
    expect(folderFor('', undefined)).toBe('my-talk');
  });
  it('finds the first free numbered folder', () => {
    const taken = new Set(['a-2', 'a-3']);
    expect(freeDir('a', (d) => (taken.has(d) ? 'nonempty' : 'missing'))).toBe('a-4');
  });
});

describe('agents', () => {
  it('builds one argument for the prompt, with the verified syntax', () => {
    const p = 'a "quoted" $(prompt); rm -rf /';
    expect(launchArgv(findAgent('claude-code')!, p)).toEqual(['claude', p]);
    expect(launchArgv(findAgent('codex')!, p)).toEqual(['codex', p]);
    expect(launchArgv(findAgent('gemini')!, p)).toEqual(['gemini', '-i', p]);
  });
  it('only prints for the agents whose syntax is not verified', () => {
    expect(launchArgv(findAgent('hermes')!, 'x')).toBeNull();
    expect(launchArgv(findAgent('opencode')!, 'x')).toBeNull();
  });
  it('knows an agent by id or command name', () => {
    expect(findAgent('claude')?.id).toBe('claude-code');
    expect(AGENTS.map((a) => a.bin)).toEqual(['claude', 'codex', 'gemini', 'hermes', 'opencode']);
  });
});

describe('launcher', () => {
  it('spawns the argv directly: no shell, the prompt stays one argument, stdio inherited', async () => {
    const calls: unknown[][] = [];
    const spawn: SpawnFn = (cmd, args, opts) => {
      calls.push([cmd, args, opts]);
      return {
        on: (e, cb) => {
          if (e === 'exit') (cb as (c: number) => void)(3);
        },
      };
    };
    const prompt = "it's `risky` $(x) && y";
    const r = await createLauncher(spawn).launch(['claude', prompt], '/work/talk');
    expect(r).toEqual({ code: 3 });
    expect(calls).toEqual([
      ['claude', [prompt], { cwd: '/work/talk', stdio: 'inherit', shell: false }],
    ]);
  });
  it('reports a command that cannot start', async () => {
    const spawn: SpawnFn = () => ({
      on: (e, cb) => {
        if (e === 'error') (cb as (x: Error) => void)(new Error('ENOENT'));
      },
    });
    expect(await createLauncher(spawn).launch(['claude', 'x'], '/w')).toEqual({ error: 'ENOENT' });
    expect(await createLauncher(spawn).launch([], '/w')).toEqual({ error: 'empty command' });
  });
});

describe('launcher plans', () => {
  const fake =
    (calls: unknown[][]): SpawnFn =>
    (c, a, o) => {
      calls.push([c, a, o]);
      return {
        on: (e, cb) => {
          if (e === 'exit') (cb as (x: number) => void)(0);
        },
      };
    };
  it('starts what the plan says, with verbatim arguments for cmd.exe', async () => {
    const calls: unknown[][] = [];
    const plan = () => ({
      ok: true as const,
      file: 'cmd.exe',
      args: ['/d', '/s', '/c', '"x"'],
      verbatim: true,
    });
    await createLauncher(fake(calls), plan).launch(['claude', 'p'], '/w');
    expect(calls).toEqual([
      [
        'cmd.exe',
        ['/d', '/s', '/c', '"x"'],
        { cwd: '/w', stdio: 'inherit', shell: false, windowsVerbatimArguments: true },
      ],
    ]);
  });
  it('does not start anything when the plan refuses, and says what to do', async () => {
    const calls: unknown[][] = [];
    const plan = () => ({ ok: false as const, reason: 'claude is a cmd script' });
    const r = await createLauncher(fake(calls), plan).launch(['claude', 'p'], '/w');
    expect(r).toEqual({ error: 'claude is a cmd script. Run the command by hand.' });
    expect(calls).toEqual([]);
  });
});

describe('editorWords', () => {
  it('splits at white space on POSIX and keeps quotes as they are', () => {
    expect(editorWords('  code   --wait ', 'linux')).toEqual(['code', '--wait']);
    expect(editorWords('"a b" c', 'darwin')).toEqual(['"a', 'b"', 'c']);
    expect(editorWords('', 'linux')).toEqual([]);
  });
  it('reads quoted words on Windows and keeps backslashes', () => {
    expect(editorWords('"C:\\Program Files\\Ed\\ed.exe" --wait -n', 'win32')).toEqual([
      'C:\\Program Files\\Ed\\ed.exe',
      '--wait',
      '-n',
    ]);
    expect(editorWords('code --wait', 'win32')).toEqual(['code', '--wait']);
    expect(editorWords('a"b c"d "" e', 'win32')).toEqual(['ab cd', '', 'e']);
    expect(editorWords('   ', 'win32')).toEqual([]);
  });
  it('falls back to notepad on Windows and vi elsewhere', () => {
    expect(fallbackEditor('win32')).toBe('notepad');
    expect(fallbackEditor('linux')).toBe('vi');
  });
});

describe('prompt', () => {
  it('is the one text of the hand-over', () => {
    expect(handoffPrompt()).toContain('Read AGENTS.md and the brief in deck.md');
  });
  it('names no product, so any agent can take it', () => {
    for (const a of AGENTS) expect(handoffPrompt().toLowerCase()).not.toContain(a.bin);
    expect(handoffPrompt()).not.toMatch(/claude|codex|gemini|cursor|copilot/i);
  });
  it('quotes for display only', () => {
    expect(quoteArg('plain-arg_1', 'linux')).toBe('plain-arg_1');
    expect(quoteArg("it's", 'linux')).toBe(`'it'\\''s'`);
    expect(quoteArg('a "b"', 'win32')).toBe('"a ""b"""');
    expect(commandLine(['claude', 'a b'], 'linux')).toBe("claude 'a b'");
  });
});

describe('decideMode', () => {
  const tty = { stdinTTY: true, stdoutTTY: true, stderrTTY: true, columns: 80, rows: 30 };
  const base = {
    env: env(),
    terminal: tty,
    agentSession: false,
    flags: { yes: false, noInput: false, json: false },
    given: { title: false, request: false, look: false },
  };
  it('asks on a terminal', () => {
    expect(decideMode(base)).toEqual({ mode: 'interactive', reason: 'terminal' });
  });
  it.each([
    ['--yes', { flags: { ...base.flags, yes: true } }, 'yes'],
    ['--no-input', { flags: { ...base.flags, noInput: true } }, 'no-input'],
    ['--json', { flags: { ...base.flags, json: true } }, 'json'],
    ['an agent session', { agentSession: true }, 'agent-session'],
    ['CI', { env: env({ CI: 'true' }) }, 'ci'],
    ['TERM=dumb', { env: env({ TERM: 'dumb' }) }, 'dumb-terminal'],
    ['piped stdin', { terminal: { ...tty, stdinTTY: false } }, 'not-a-terminal'],
    ['piped stdout', { terminal: { ...tty, stdoutTTY: false } }, 'not-a-terminal'],
    [
      'all three answers',
      { given: { title: true, request: true, look: true } },
      'all-answers-given',
    ],
  ])('does not ask with %s', (_n, over, reason) => {
    expect(decideMode({ ...base, ...over })).toEqual({ mode: 'flags', reason });
  });
  it('still asks when only some answers are given, and treats CI=0 as unset', () => {
    expect(
      decideMode({ ...base, given: { ...base.given, title: true }, env: env({ CI: '0' }) }).mode,
    ).toBe('interactive');
  });
});

describe('flags', () => {
  const facts = {
    dirState: () => 'missing' as const,
    savedTemplates: () => ['workshop'],
    env: env(),
  };
  it('reads the look as theme, saved template or words', () => {
    expect(lookFromFlag(undefined, [])).toEqual({ kind: 'surprise' });
    expect(lookFromFlag('surprise', [])).toEqual({ kind: 'surprise' });
    expect(lookFromFlag('mono-bw', [])).toEqual({ kind: 'theme', value: 'mono-bw' });
    expect(lookFromFlag('workshop', ['workshop'])).toEqual({ kind: 'template', value: 'workshop' });
    expect(lookFromFlag('warm and calm', [])).toEqual({ kind: 'text', value: 'warm and calm' });
  });
  it('maps agent names', () => {
    expect(agentFromFlag(undefined)).toBeUndefined();
    expect(agentFromFlag('claude')).toBe('claude-code');
  });
  it('uses defaults for what was not given and renames a busy folder made from the title', () => {
    const a = {
      title: 'Talk',
      request: undefined,
      look: undefined,
      agent: undefined,
      dir: undefined,
    };
    const r = resultFromFlags(a, {
      ...facts,
      dirState: (d) => (d === 'talk' ? 'nonempty' : 'missing'),
    });
    expect(r).toMatchObject({
      dir: 'talk-2',
      title: 'Talk',
      request: '',
      look: { kind: 'surprise' },
      agent: undefined,
      lang: 'en',
      aspect: '16:9',
    });
    const given = resultFromFlags({ ...a, dir: 'talk' }, { ...facts, dirState: () => 'nonempty' });
    expect(given.dir).toBe('talk');
  });
  it('has no agent unless --agent names one', () => {
    const a = { title: undefined, request: undefined, look: undefined, dir: 'x' };
    expect(resultFromFlags({ ...a, agent: undefined }, facts).agent).toBeUndefined();
    expect(resultFromFlags({ ...a, agent: 'codex' }, facts).agent).toBe('codex');
  });
});
