import { describe, expect, it } from 'vitest';
import { fakeAgents, makeDeps, memoryFs } from '@pnyx/app/testing';
import { COMMAND_TABLE } from '../../src/commands/table';
import { CLI_CATALOG } from '../../src/messages/catalog';
import { runCli } from '../helpers/host';

/** What is left of a text after quoted parts: a command in backticks or a string in double quotes. */
const undelimited = (text: string): string => text.replace(/`[^`]*`/g, '').replace(/"[^"]*"/g, '');

describe('the package scope in printed text', () => {
  const catalog = Object.values(CLI_CATALOG).flatMap((e) => [
    e.message,
    ...('fix' in e && typeof e.fix === 'string' ? [e.fix] : []),
  ]);
  const commands = COMMAND_TABLE.flatMap((c) => [
    c.summary,
    c.description ?? '',
    ...c.args.map((a) => a.summary),
    ...c.options.map((o) => o.summary),
    ...c.examples,
  ]);

  it('never has a backslash before the scope in any message or help text', () => {
    for (const text of [...catalog, ...commands]) expect(text).not.toMatch(/\\+@/);
  });
  it('is always in backticks where a message names the package', () => {
    for (const text of [...catalog, ...commands])
      expect(undelimited(text), text).not.toMatch(/@pnyx\//);
  });

  it('is delimited in everything init prints, and no backslash comes before it', async () => {
    const outputs: string[] = [];
    const home = memoryFs({ '.gemini/settings.json': '{}' }, '/tmp/home');
    const base = makeDeps().deps.system;
    const argvs = [
      ['init', '--dry-run'],
      ['init', '--yes', '--no-skill'],
      ['init', '--yes', '--write', '--no-skill'],
    ];
    for (const argv of argvs)
      for (const installed of [
        ['claude', 'amp', 'gemini', 'codex', 'npx'],
        ['claude', 'pnyx'],
      ]) {
        const r = await runCli(argv, {
          files: {},
          deps: { agents: fakeAgents({ installed, tools: 3 }), userHome: home, system: base },
        });
        outputs.push(r.out, r.err);
      }
    const reg = await runCli(['init', '--yes', '--no-skill'], {
      files: {},
      deps: {
        agents: fakeAgents({ installed: ['claude'], reply: () => ({ code: null, shim: true }) }),
      },
    });
    outputs.push(reg.out);
    for (const out of outputs) {
      expect(out).not.toMatch(/\\+@/);
      // A line of a file diff holds JSON strings, which are delimited by their quotes.
      for (const line of out.split('\n')) expect(undelimited(line), line).not.toMatch(/@pnyx\//);
    }
    expect(outputs.join('\n')).toContain('`npm install --global @pnyx/cli`');
  });
});
