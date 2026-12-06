// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ENV_LINKS } from '../config/generated';
import { json, shellLine, toml } from './format';
import { entry } from './spec';
import type { Generator } from './types';

const LINKS = ENV_LINKS;

const mcpServers = (spec: Parameters<Generator>[0]) =>
  json({ mcpServers: { [spec.name]: entry(spec) } });

export const claudeCode: Generator = (spec) => [
  {
    label: 'Command',
    kind: 'shell',
    where:
      'Run in a terminal. Add --scope user for every project, --scope project to write .mcp.json.',
    text: shellLine([
      'claude',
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
    label: 'Project file',
    kind: 'json',
    where: '.mcp.json in the project root',
    text: mcpServers(spec),
  },
  {
    label: 'Plugin',
    kind: 'shell',
    where: 'Inside Claude Code. Installs the skill and the server together.',
    text: '/plugin marketplace add lukassto/pnyx\n/plugin install pnyx@pnyx',
  },
];

export const claudeDesktop: Generator = (spec) => [
  {
    label: 'Config file',
    kind: 'json',
    where:
      'macOS: ~/Library/Application Support/Claude/claude_desktop_config.json. Windows: %APPDATA%\\Claude\\claude_desktop_config.json. Restart the app after editing.',
    text: mcpServers(spec),
  },
];

export const codex: Generator = (spec) => [
  {
    label: 'Command',
    kind: 'shell',
    where: 'Run in a terminal.',
    text: shellLine(['codex', 'mcp', 'add', spec.name, '--', spec.command, ...spec.args]),
  },
  {
    label: 'Config file',
    kind: 'toml',
    where: '~/.codex/config.toml, or .codex/config.toml in a trusted project',
    text: toml(`mcp_servers.${spec.name}`, entry(spec)),
  },
];

export const vscode: Generator = (spec) => {
  const server = { name: spec.name, type: 'stdio', ...entry(spec) };
  const link = `vscode:mcp/install?${encodeURIComponent(JSON.stringify(server))}`;
  const web = `${LINKS.vscodeRedirect}?url=${encodeURIComponent(link)}`;
  return [
    {
      label: 'Workspace file',
      kind: 'json',
      where: '.vscode/mcp.json in the workspace',
      text: json({ servers: { [spec.name]: { type: 'stdio', ...entry(spec) } } }),
    },
    {
      label: 'Command',
      kind: 'shell',
      where: 'Run in a terminal. Adds the server to your user profile.',
      text: shellLine(['code', '--add-mcp', JSON.stringify(server)]),
    },
    { label: 'Install link', kind: 'url', where: 'Opens the install page in VS Code.', text: link },
    {
      label: 'README badge',
      kind: 'markdown',
      where: 'For a README. The image address is a shields.io badge, not an official asset.',
      text: `[![Install in VS Code](${LINKS.badge}/VS_Code-Install_${spec.name}-0098FF?style=flat-square&logo=visualstudiocode&logoColor=white)](${web})`,
    },
  ];
};

export const cursor: Generator = (spec) => {
  const config = Buffer.from(JSON.stringify(entry(spec))).toString('base64');
  const link = `cursor://anysphere.cursor-deeplink/mcp/install?name=${spec.name}&config=${encodeURIComponent(config)}`;
  return [
    {
      label: 'Config file',
      kind: 'json',
      where: '~/.cursor/mcp.json for every project, .cursor/mcp.json for one project',
      text: mcpServers(spec),
    },
    { label: 'Install link', kind: 'url', where: 'Opens the install page in Cursor.', text: link },
  ];
};
