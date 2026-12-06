// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { json, shellLine } from './format';
import { entry } from './spec';
import type { Generator } from './types';

const mcpServers = (spec: Parameters<Generator>[0], extra: Record<string, unknown> = {}) =>
  json({ mcpServers: { [spec.name]: { ...extra, ...entry(spec) } } });

export const copilotCli: Generator = (spec) => [
  {
    label: 'Command',
    kind: 'shell',
    where: 'Run in a terminal.',
    text: shellLine(['copilot', 'mcp', 'add', spec.name, '--', spec.command, ...spec.args]),
  },
  {
    label: 'Config file',
    kind: 'json',
    where:
      '~/.copilot/mcp-config.json for every project (or $COPILOT_HOME/mcp-config.json), .mcp.json or .github/mcp.json in a project',
    text: json({
      mcpServers: { [spec.name]: { type: 'local', ...entry(spec), tools: ['*'] } },
    }),
  },
];

export const amp: Generator = (spec) => [
  {
    label: 'Command',
    kind: 'shell',
    where: 'Run in a terminal.',
    text: shellLine(['amp', 'mcp', 'add', spec.name, '--', spec.command, ...spec.args]),
  },
  {
    label: 'Settings',
    kind: 'json',
    where:
      '~/.config/amp/settings.json. Servers in .amp/settings.json of a project need approval first: amp mcp approve pnyx.',
    text: json({ 'amp.mcpServers': { [spec.name]: entry(spec) } }),
  },
];

export const crush: Generator = (spec) => [
  {
    label: 'Config file',
    kind: 'json',
    where:
      'The JSON form of the Crush configuration. The same page shows the crushrc form, which uses the "mcp add" command.',
    text: json({ mcp: { [spec.name]: { type: 'stdio', ...entry(spec) } } }),
  },
];

export const qwen: Generator = (spec) => [
  {
    label: 'Settings',
    kind: 'json',
    where: '~/.qwen/settings.json for every project, .qwen/settings.json for one project',
    text: mcpServers(spec),
  },
];

export const droid: Generator = (spec) => [
  {
    label: 'Config file',
    kind: 'json',
    where: '~/.factory/mcp.json for every project, .factory/mcp.json in the project root',
    text: mcpServers(spec, { type: 'stdio' }),
  },
];

export const kimi: Generator = (spec) => [
  {
    label: 'Command',
    kind: 'shell',
    where: 'Run in a terminal.',
    text: shellLine([
      'kimi',
      'mcp',
      'add',
      '--transport',
      'stdio',
      spec.name,
      '--',
      spec.command,
      ...spec.args,
    ]),
  },
  {
    label: 'Config file',
    kind: 'json',
    where: '~/.kimi/mcp.json, or another file with kimi --mcp-config-file <path>',
    text: mcpServers(spec),
  },
];

export const roo: Generator = (spec) => [
  {
    label: 'Project file',
    kind: 'json',
    where:
      '.roo/mcp.json in the project root. For every project use Edit Global MCP in the MCP panel (mcp_settings.json).',
    text: mcpServers(spec),
  },
];

export const generic: Generator = (spec) => [
  {
    label: 'The facts',
    kind: 'markdown',
    where: 'What any MCP client needs to start the server.',
    text: [
      '- Transport: stdio',
      `- Command: ${spec.command}`,
      `- Arguments: ${spec.args.join(' ')}`,
      '- Environment variables: none',
      '- API key: none, pnyx calls no model',
      '- Needs: Node 22.14 or newer',
      `- Server name: ${spec.name}`,
    ].join('\n'),
  },
  {
    label: 'Common JSON shape',
    kind: 'json',
    where: 'The shape most MCP clients read from their config file.',
    text: mcpServers(spec),
  },
  {
    label: 'If your tool differs',
    kind: 'markdown',
    where: 'What to change.',
    text: 'Keep the command and the arguments. Change only the wrapper: another top-level key (for example `servers` or `context_servers`), another format (TOML or YAML), or a `type` field with the value `stdio`. A model or provider is set in the agent, never here.',
  },
];
