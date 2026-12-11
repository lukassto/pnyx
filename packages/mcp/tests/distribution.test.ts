import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DASHES } from './helpers/dashes';
import { describe, expect, it } from 'vitest';
import { serverSpec } from '@pnyx/app/clients';
import { MCP_DEFAULTS } from '../src/config/defaults';
import { TOOLS } from '../src/tools/index';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters -- the caller states the shape of the JSON file
const read = <T extends object>(path: string): T =>
  JSON.parse(readFileSync(join(root, path), 'utf8')) as T;
const pkg = read<{ version: string; mcpName: string }>('packages/mcp/package.json');
const spec = serverSpec();

describe('distribution files', () => {
  it('run the same server as the client configs', () => {
    const plugin = read<{ mcpServers: Record<string, unknown> }>('.claude-plugin/plugin.json');
    const gemini = read<{ mcpServers: Record<string, unknown> }>('gemini-extension.json');
    const expected = { command: spec.command, args: spec.args };
    expect(plugin.mcpServers.pnyx).toEqual(expected);
    expect(gemini.mcpServers.pnyx).toEqual(expected);
  });

  it('keep one version everywhere', () => {
    const plugin = read<{ version: string }>('.claude-plugin/plugin.json');
    const registry = read<{ version: string; packages: { version: string }[] }>('server.json');
    const bundle = read<{ version: string }>('mcpb/manifest.json');
    const gemini = read<{ version: string }>('gemini-extension.json');
    for (const v of [
      plugin.version,
      registry.version,
      registry.packages[0]?.version,
      bundle.version,
      gemini.version,
    ])
      expect(v).toBe(pkg.version);
  });

  it('list a marketplace entry that matches the plugin', () => {
    const plugin = read<{ name: string }>('.claude-plugin/plugin.json');
    const market = read<{
      name: string;
      owner: { name: string };
      plugins: { name: string; source: string }[];
    }>('.claude-plugin/marketplace.json');
    expect(market.plugins.map((p) => p.name)).toEqual([plugin.name]);
    expect(market.plugins[0]?.source).toBe('./');
    expect(market.owner.name).not.toBe('');
  });

  it('registers the server under one namespace that matches mcpName', () => {
    const registry = read<{
      name: string;
      description: string;
      packages: { identifier: string; transport: { type: string } }[];
    }>('server.json');
    expect(registry.name).toBe(pkg.mcpName);
    expect(registry.name).toMatch(/^io\.github\.[A-Za-z0-9-]+\/pnyx$/);
    expect(registry.description.length).toBeLessThanOrEqual(100);
    expect(registry.packages[0]).toMatchObject({
      identifier: '@pnyx/cli',
      transport: { type: 'stdio' },
    });
  });

  it('describes the same tools in the Claude Desktop bundle', () => {
    const bundle = read<{
      manifest_version: string;
      tools: { name: string }[];
      server: { entry_point: string; mcp_config: { args: string[]; env: Record<string, string> } };
      user_config: Record<string, unknown>;
    }>('mcpb/manifest.json');
    expect(bundle.manifest_version).toBe('0.3');
    expect(bundle.tools.map((t) => t.name)).toEqual(TOOLS.map((t) => t.name));
    expect(bundle.server.mcp_config.args[0]).toContain(bundle.server.entry_point);
    expect(Object.keys(bundle.server.mcp_config.env)).toEqual([MCP_DEFAULTS.env.root]);
    expect(Object.keys(bundle.user_config)).toEqual(['workspace']);
    expect(existsSync(join(root, 'mcpb/server/package.json'))).toBe(true);
  });
});

describe('the skill', () => {
  const dir = join(root, 'skills/pnyx');
  const text = readFileSync(join(dir, 'SKILL.md'), 'utf8');
  const front = /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1] ?? '';
  const field = (name: string): string => new RegExp(`^${name}: (.*)$`, 'm').exec(front)?.[1] ?? '';

  it('has frontmatter that every Agent Skills client accepts', () => {
    expect(field('name')).toBe('pnyx');
    expect(field('name')).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(field('name').length).toBeLessThanOrEqual(64);
    expect(field('description').length).toBeGreaterThan(40);
    expect(field('description').length).toBeLessThanOrEqual(1024);
    const keys = front.split('\n').map((l) => l.split(':')[0]);
    expect(keys).toEqual(['name', 'description', 'license']);
  });

  it('stays small, because it competes for context', () => {
    // Detail lives in reference files that are read on demand; the skill keeps the first-try path.
    expect(text.split('\n').length).toBeLessThan(70);
    expect(text.length).toBeLessThan(4000);
  });

  it('links only to reference files that exist', () => {
    const links = [...text.matchAll(/`(reference\/[^`<>]+\.md)`/g)].map((m) => m[1] ?? '');
    expect(links.length).toBeGreaterThan(4);
    for (const link of links) expect(existsSync(join(dir, link)), link).toBe(true);
  });

  it('has no em dashes or spaced en dashes in any skill file', () => {
    const walk = (d: string): string[] =>
      readdirSync(d).flatMap((n) =>
        statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)],
      );
    for (const file of walk(dir)) expect(readFileSync(file, 'utf8'), file).not.toMatch(DASHES);
  });
});
