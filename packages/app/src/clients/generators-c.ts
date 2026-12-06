// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ENV_CLIENT_TIMEOUT_SEC, ENV_LINKS } from '../config/generated';
import { json, yaml } from './format';
import { entry } from './spec';
import type { Generator } from './types';

const mcpServers = (spec: Parameters<Generator>[0]) =>
  json({ mcpServers: { [spec.name]: entry(spec) } });

export const cline: Generator = (spec) => [
  {
    label: 'Config file',
    kind: 'json',
    where:
      'Cline CLI: ~/.cline/data/settings/cline_mcp_settings.json. In the editor extension use MCP Servers, Configure.',
    text: json({ mcpServers: { [spec.name]: { ...entry(spec), disabled: false } } }),
  },
];

export const continueDev: Generator = (spec) => [
  {
    label: 'Config file',
    kind: 'yaml',
    where: '.continue/mcpServers/pnyx.yaml in the workspace. MCP works in agent mode.',
    text: yaml({
      name: spec.name,
      version: '0.0.1',
      schema: 'v1',
      mcpServers: [{ name: spec.name, type: 'stdio', command: spec.command, args: [...spec.args] }],
    }),
  },
];

export const goose: Generator = (spec) => {
  const query = [
    `cmd=${encodeURIComponent(spec.command)}`,
    ...spec.args.map((a) => `arg=${encodeURIComponent(a)}`),
    `id=${spec.name}`,
    `name=${spec.name}`,
    'description=Slide%20decks%20from%20structured%20data',
    `timeout=${ENV_CLIENT_TIMEOUT_SEC}`,
  ].join('&');
  return [
    {
      label: 'Config file',
      kind: 'yaml',
      where: '~/.config/goose/config.yaml, or run goose configure',
      text: yaml({
        extensions: {
          [spec.name]: {
            name: spec.name,
            type: 'stdio',
            cmd: spec.command,
            args: [...spec.args],
            enabled: true,
            envs: {},
            timeout: ENV_CLIENT_TIMEOUT_SEC,
          },
        },
      }),
    },
    {
      label: 'Install link',
      kind: 'url',
      where: 'Opens the install page in Goose.',
      text: `goose://extension?${query}`,
    },
  ];
};

export const opencode: Generator = (spec) => [
  {
    label: 'Config file',
    kind: 'json',
    where:
      'opencode.json in the project. The documented shape nests servers under mcp.servers, older versions put them directly under mcp.',
    text: json({
      $schema: ENV_LINKS.opencodeSchema,
      mcp: { servers: { [spec.name]: { type: 'local', command: [spec.command, ...spec.args] } } },
    }),
  },
];

export const jetbrains: Generator = (spec) => [
  {
    label: 'AI Assistant',
    kind: 'json',
    where: 'Settings, Tools, AI Assistant, Model Context Protocol (MCP), Add, paste the JSON.',
    text: mcpServers(spec),
  },
  {
    label: 'Junie',
    kind: 'json',
    where: '.junie/mcp/mcp.json in the project, or ~/.junie/mcp/mcp.json for every project',
    text: mcpServers(spec),
  },
];
