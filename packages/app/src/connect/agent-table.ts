// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { ServerSpec } from '../clients/types';
import type { AgentDef } from './types';
import { ENV_CONNECT_DOCS, ENV_DOCS } from '../config/generated';

const DOCS = ENV_DOCS;
const CONNECT_DOCS = ENV_CONNECT_DOCS;

const launch = (spec: ServerSpec): string[] => [spec.command, ...spec.args];
const dashed =
  (...head: string[]) =>
  (spec: ServerSpec) => [...head, spec.name, '--', ...launch(spec)];
const remove =
  (...head: string[]) =>
  (spec: ServerSpec) => [...head, spec.name];

/**
 * Every agent `pnyx init` knows, with the commands its own documentation gives. An add command is
 * listed only when an official page shows it and it needs no question. Anything else is printed.
 * `reload` is a command the agent's own documentation gives for picking up a new server in a
 * running session, and null where it only reads its servers at start.
 */
export const AGENT_TABLE: readonly AgentDef[] = [
  {
    id: 'claude-code',
    label: 'Claude Code',
    bin: 'claude',
    aliases: ['claude'],
    add: (s) => ['claude', 'mcp', 'add', '--scope', 'user', s.name, '--', ...launch(s)],
    list: ['claude', 'mcp', 'list'],
    remove: remove('claude', 'mcp', 'remove'),
    source: DOCS.claudeCode,
    reload: '/mcp',
  },
  {
    id: 'codex',
    label: 'OpenAI Codex',
    bin: 'codex',
    aliases: [],
    add: dashed('codex', 'mcp', 'add'),
    list: ['codex', 'mcp', 'list'],
    remove: null,
    source: DOCS.codex,
    reload: null,
  },
  {
    id: 'gemini',
    label: 'Gemini CLI',
    bin: 'gemini',
    aliases: [],
    add: { print: 'unverified' },
    list: ['gemini', 'mcp', 'list'],
    remove: (s) => ['gemini', 'mcp', 'remove', '-s', 'user', s.name],
    source: CONNECT_DOCS.geminiRepo,
    reload: '/mcp refresh',
  },
  {
    id: 'hermes',
    label: 'Hermes Agent',
    bin: 'hermes',
    aliases: [],
    add: { print: 'interactive' },
    list: ['hermes', 'mcp', 'list'],
    remove: remove('hermes', 'mcp', 'remove'),
    source: DOCS.hermes,
    reload: '/reload mcp',
  },
  {
    id: 'opencode',
    label: 'OpenCode',
    bin: 'opencode',
    aliases: [],
    add: { print: 'unverified' },
    list: ['opencode', 'mcp', 'list'],
    remove: null,
    source: DOCS.opencode,
    reload: null,
  },
  {
    id: 'vscode',
    label: 'VS Code',
    bin: 'code',
    aliases: ['code'],
    add: (s) => [
      'code',
      '--add-mcp',
      JSON.stringify({ name: s.name, type: 'stdio', command: s.command, args: [...s.args] }),
    ],
    list: null,
    remove: null,
    source: CONNECT_DOCS.vscodeCopilot,
    reload: 'Developer: Reload Window',
  },
  {
    id: 'cursor',
    label: 'Cursor',
    bin: 'cursor',
    aliases: [],
    add: { print: 'undocumented' },
    list: null,
    remove: null,
    source: DOCS.cursor,
    reload: null,
  },
  {
    id: 'copilot-cli',
    label: 'GitHub Copilot CLI',
    bin: 'copilot',
    aliases: ['copilot'],
    add: dashed('copilot', 'mcp', 'add'),
    list: ['copilot', 'mcp', 'list'],
    remove: remove('copilot', 'mcp', 'remove'),
    source: DOCS.copilotCli,
    reload: null,
  },
  {
    id: 'amp',
    label: 'Amp',
    bin: 'amp',
    aliases: [],
    add: dashed('amp', 'mcp', 'add'),
    list: null,
    remove: null,
    source: DOCS.amp,
    reload: null,
  },
  {
    id: 'kimi',
    label: 'Kimi CLI',
    bin: 'kimi',
    aliases: [],
    add: dashed('kimi', 'mcp', 'add'),
    list: ['kimi', 'mcp', 'list'],
    remove: remove('kimi', 'mcp', 'remove'),
    source: CONNECT_DOCS.kimiReference,
    reload: null,
  },
  {
    id: 'qwen',
    label: 'Qwen Code',
    bin: 'qwen',
    aliases: [],
    add: { print: 'unverified' },
    list: ['qwen', 'mcp', 'list'],
    remove: remove('qwen', 'mcp', 'remove'),
    source: DOCS.qwen,
    reload: null,
  },
  {
    id: 'droid',
    label: 'Droid (Factory)',
    bin: 'droid',
    aliases: [],
    // The page quotes the command as one string, so it is one argument here too.
    add: (s) => ['droid', 'mcp', 'add', s.name, launch(s).join(' ')],
    list: ['droid', 'mcp', 'list'],
    remove: remove('droid', 'mcp', 'remove'),
    source: DOCS.droid,
    reload: null,
  },
];

/** An agent by id, command name or alias. */
export const findAgentDef = (name: string): AgentDef | undefined =>
  AGENT_TABLE.find((a) => a.id === name || a.bin === name || a.aliases.includes(name));
