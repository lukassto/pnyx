// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { MORE_META } from './meta-more';
import type { ClientInfo } from './types';
import { ENV_DOCS } from '../config/generated';

const DOCS = ENV_DOCS;

const DAY = '2026-12-02';
const AGENTS = ['.agents/skills/', '~/.agents/skills/'];

/**
 * What is known about each client and how sure it is. `verified` is `yes` only when the shape was
 * read on an official page. Anything else says so in `caveat`.
 */
const BASE_META: readonly ClientInfo[] = [
  {
    id: 'claude-code',
    label: 'Claude Code',
    verified: 'yes',
    source: DOCS.claudeCode,
    checked: DAY,
    caveat: '',
    skills: ['.claude/skills/', '~/.claude/skills/'],
    instructions: 'CLAUDE.md (reads AGENTS.md only when no CLAUDE.md exists, so import it)',
  },
  {
    id: 'claude-desktop',
    label: 'Claude Desktop',
    verified: 'yes',
    source: DOCS.claudeDesktop,
    checked: DAY,
    caveat: 'The MCPB bundle install flow was not checked.',
    skills: [],
    instructions: '',
  },
  {
    id: 'codex',
    label: 'OpenAI Codex',
    verified: 'yes',
    source: DOCS.codex,
    checked: DAY,
    caveat: 'The old developers.openai.com address redirects here.',
    skills: AGENTS,
    instructions: 'AGENTS.md',
  },
  {
    id: 'vscode',
    label: 'VS Code with GitHub Copilot',
    verified: 'partial',
    source: DOCS.vscode,
    checked: DAY,
    caveat:
      'The user-profile mcp.json path and the badge image are not documented. The install link format is.',
    skills: ['.github/skills/', '.claude/skills/', '.agents/skills/'],
    instructions: 'AGENTS.md or .github/copilot-instructions.md',
  },
  {
    id: 'cursor',
    label: 'Cursor',
    verified: 'no',
    source: DOCS.cursor,
    checked: DAY,
    caveat:
      'The official pages could not be read, the shapes come from a search snippet of the install-links page and third-party sources.',
    skills: ['.cursor/skills/', '.agents/skills/'],
    instructions: 'AGENTS.md',
  },
  {
    id: 'windsurf',
    label: 'Windsurf',
    verified: 'yes',
    source: DOCS.windsurf,
    checked: DAY,
    caveat: 'Two config files exist, check which one your build reads.',
    skills: ['.devin/skills/', '.agents/skills/', '~/.config/devin/skills/'],
    instructions: 'AGENTS.md',
  },
  {
    id: 'zed',
    label: 'Zed',
    verified: 'partial',
    source: DOCS.zed,
    checked: DAY,
    caveat: 'The settings file path per OS was not documented on the page.',
    skills: AGENTS,
    instructions: 'AGENTS.md',
  },
  {
    id: 'gemini',
    label: 'Gemini CLI',
    verified: 'partial',
    source: DOCS.gemini,
    checked: DAY,
    caveat:
      'The "gemini mcp add" argument order was not run. The docs show a banner about Antigravity CLI replacing it for some plans.',
    skills: ['.gemini/skills/', '.agents/skills/', '~/.gemini/skills/', '~/.agents/skills/'],
    instructions: 'GEMINI.md',
  },
  {
    id: 'hermes',
    label: 'Hermes Agent',
    verified: 'partial',
    source: DOCS.hermes,
    checked: DAY,
    caveat:
      'The "hermes mcp add" line is composed from the command table and was not run. The desktop app config location is not documented.',
    skills: ['.hermes/skills/', '.agents/skills/', '~/.hermes/skills/'],
    instructions: 'AGENTS.md (first match wins after .hermes.md)',
  },
  {
    id: 'cline',
    label: 'Cline',
    verified: 'partial',
    source: DOCS.cline,
    checked: DAY,
    caveat: 'The editor extension file path is not documented, use its Configure button.',
    skills: ['.cline/skills/', '.claude/skills/', '~/.cline/skills/'],
    instructions: '',
  },
  {
    id: 'continue',
    label: 'Continue',
    verified: 'yes',
    source: DOCS.continue,
    checked: DAY,
    caveat: '',
    skills: [],
    instructions: '',
  },
  {
    id: 'goose',
    label: 'Goose',
    verified: 'yes',
    source: DOCS.goose,
    checked: DAY,
    caveat: 'Only the macOS config path is documented.',
    skills: AGENTS,
    instructions: '.goosehints',
  },
  {
    id: 'opencode',
    label: 'OpenCode',
    verified: 'partial',
    source: DOCS.opencode,
    checked: DAY,
    caveat:
      'The global config path was not documented. The server list shape differs between versions.',
    skills: ['.opencode/skills/', '.claude/skills/', '.agents/skills/'],
    instructions: 'AGENTS.md',
  },
  {
    id: 'jetbrains',
    label: 'JetBrains AI Assistant and Junie',
    verified: 'partial',
    source: DOCS.jetbrains,
    checked: DAY,
    caveat:
      'Whether env values are accepted in the AI Assistant dialog was not checked. Junie paths come from junie.jetbrains.com/docs/junie-cli-mcp-configuration.html.',
    skills: [],
    instructions: '.junie/guidelines.md',
  },
];

/** Every supported agent client, with where its MCP config lives and which docs say so. */
export const CLIENT_META: readonly ClientInfo[] = [...BASE_META, ...MORE_META];
