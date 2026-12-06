import { FORBIDDEN_DASHES as DASHES } from '../helpers/dashes';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { CLIENT_META } from '../../src/clients/meta';
import { CLIENT_IDS, clientConfig, listClients } from '../../src/clients/registry';
import { serverSpec } from '../../src/clients/spec';
import type { ClientConfig, Snippet } from '../../src/clients/types';

const get = (id: string): ClientConfig => {
  const config = clientConfig(id);
  if (config === undefined) throw new Error(`no config for ${id}`);
  return config;
};
const all = CLIENT_IDS.map(get);
const render = (config: ClientConfig): string =>
  config.snippets.map((s) => `## ${s.label}\n${s.where}\n\n${s.text}\n`).join('\n');
const of = (config: ClientConfig, kind: Snippet['kind']) =>
  config.snippets.filter((s) => s.kind === kind);

describe('client configs', () => {
  it('covers the twenty-two clients and returns undefined for others', () => {
    expect(listClients()).toHaveLength(22);
    expect(clientConfig('nope')).toBeUndefined();
    expect(new Set(CLIENT_META.map((m) => m.id)).size).toBe(22);
  });

  it.each(all.map((c) => [c.id, c] as const))('%s matches its fixture', async (id, config) => {
    await expect(render(config)).toMatchFileSnapshot(`../fixtures/clients/${id}.txt`);
  });

  it('every json snippet is valid json and every yaml snippet is valid yaml', () => {
    for (const config of all) {
      for (const s of of(config, 'json'))
        expect(() => void JSON.parse(s.text), config.id).not.toThrow();
      for (const s of of(config, 'yaml')) expect(() => void parse(s.text), config.id).not.toThrow();
    }
  });

  it('starts the same server everywhere: npx -y @pnyx/cli mcp', () => {
    for (const config of all) {
      const text = config.snippets.map((s) => s.text).join('\n');
      expect(text, config.id).toMatch(/npx/);
      expect(text, config.id).toMatch(/@pnyx(%2F|\/)cli/);
    }
  });

  it('pins the version when asked', () => {
    const pinned = clientConfig('claude-desktop', serverSpec('1.2.3'));
    expect(pinned?.snippets[0]?.text).toContain('"@pnyx/cli@1.2.3"');
    const hermes = clientConfig('hermes', serverSpec('1.2.3'));
    expect(parse(hermes?.snippets[0]?.text ?? '')).toEqual({
      mcp_servers: { pnyx: { command: 'npx', args: ['-y', '@pnyx/cli@1.2.3', 'mcp'] } },
    });
  });

  it('builds a VS Code link whose payload decodes to the server', () => {
    const link = of(get('vscode'), 'url')[0]?.text ?? '';
    expect(link.startsWith('vscode:mcp/install?')).toBe(true);
    expect(JSON.parse(decodeURIComponent(link.split('?')[1] ?? ''))).toEqual({
      name: 'pnyx',
      type: 'stdio',
      command: 'npx',
      args: ['-y', '@pnyx/cli', 'mcp'],
    });
  });

  it('builds a Cursor link with base64 config and a Goose link with one arg per argument', () => {
    const cursor = of(get('cursor'), 'url')[0]?.text ?? '';
    const config = new URL(cursor).searchParams.get('config') ?? '';
    expect(JSON.parse(Buffer.from(config, 'base64').toString())).toEqual({
      command: 'npx',
      args: ['-y', '@pnyx/cli', 'mcp'],
    });
    const goose = new URL(of(get('goose'), 'url')[0]?.text ?? '');
    expect(goose.searchParams.getAll('arg')).toEqual(['-y', '@pnyx/cli', 'mcp']);
  });

  it('writes toml tables for Codex', () => {
    const text = of(get('codex'), 'toml')[0]?.text ?? '';
    expect(text).toBe('[mcp_servers.pnyx]\ncommand = "npx"\nargs = ["-y", "@pnyx/cli", "mcp"]');
  });

  it('serves the generic entry under the alias any', () => {
    const generic = get('generic');
    expect(clientConfig('any')).toEqual(generic);
    expect(generic.verified).toBe('partial');
    const [facts, shape] = generic.snippets;
    expect(facts?.text).toContain('Transport: stdio');
    expect(facts?.text).toContain('Arguments: -y @pnyx/cli mcp');
    expect(facts?.text).toContain('Needs: Node 22.14 or newer');
    expect(JSON.parse(shape?.text ?? '')).toEqual({
      mcpServers: { pnyx: { command: 'npx', args: ['-y', '@pnyx/cli', 'mcp'] } },
    });
    expect(CLIENT_IDS).not.toContain('any');
  });

  it('uses the documented key and type for the newer clients', () => {
    const first = (id: string) => JSON.parse(of(get(id), 'json')[0]?.text ?? '') as never;
    expect(Object.keys(first('amp'))).toEqual(['amp.mcpServers']);
    expect(Object.keys(first('crush'))).toEqual(['mcp']);
    const copilot = first('copilot-cli') as { mcpServers: { pnyx: { type: string } } };
    expect(copilot.mcpServers.pnyx.type).toBe('local');
  });

  it('states what is unverified for every client that is not fully verified', () => {
    for (const m of CLIENT_META) {
      if (m.verified !== 'yes') expect(m.caveat, m.id).not.toBe('');
      expect(m.source, m.id).toMatch(/^https:\/\//);
    }
  });

  it('quotes shell words and keeps output free of em dashes', () => {
    const shell = of(get('vscode'), 'shell')[0]?.text ?? '';
    expect(shell.startsWith("code --add-mcp '{")).toBe(true);
    for (const config of all) expect(render(config), config.id).not.toMatch(DASHES);
  });
});
