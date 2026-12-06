// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { json, shellLine, yaml } from './format';
import { entry } from './spec';
import type { Generator } from './types';

const mcpServers = (spec: Parameters<Generator>[0]) =>
  json({ mcpServers: { [spec.name]: entry(spec) } });

export const windsurf: Generator = (spec) => [
  {
    label: 'Config file',
    kind: 'json',
    where:
      '~/.codeium/windsurf/mcp_config.json. Newer builds may read ~/.config/devin/mcp_config.json instead, use the "Open MCP config file" action of Cascade to see which.',
    text: mcpServers(spec),
  },
];

export const zed: Generator = (spec) => [
  {
    label: 'Settings',
    kind: 'json',
    where: 'settings.json, open it with the action "zed: open settings file"',
    text: json({ context_servers: { [spec.name]: { ...entry(spec), env: spec.env ?? {} } } }),
  },
];

export const gemini: Generator = (spec) => [
  {
    label: 'Settings',
    kind: 'json',
    where: '~/.gemini/settings.json for every project, .gemini/settings.json for one project',
    text: mcpServers(spec),
  },
  {
    label: 'Command',
    kind: 'shell',
    where: 'Run in a terminal. The argument order is taken from the usage line and was not run.',
    text: shellLine(['gemini', 'mcp', 'add', '-s', 'user', spec.name, spec.command, ...spec.args]),
  },
  {
    label: 'Extension manifest',
    kind: 'json',
    where: 'gemini-extension.json at the root of the extension folder',
    text: json({
      name: spec.name,
      version: '0.0.0',
      mcpServers: { [spec.name]: entry(spec) },
      contextFileName: 'GEMINI.md',
    }),
  },
];

export const hermes: Generator = (spec) => [
  {
    label: 'Config file',
    kind: 'yaml',
    where: '~/.hermes/config.yaml. Run /reload mcp in a running session.',
    text: yaml({ mcp_servers: { [spec.name]: { command: spec.command, args: [...spec.args] } } }),
  },
  {
    label: 'Command',
    kind: 'shell',
    where: 'Run in a terminal. Composed from the command reference and not run.',
    text: shellLine([
      'hermes',
      'mcp',
      'add',
      spec.name,
      '--command',
      spec.command,
      '--args',
      ...spec.args,
    ]),
  },
];
