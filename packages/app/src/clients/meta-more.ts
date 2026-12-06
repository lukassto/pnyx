// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { ClientInfo } from './types';
import { ENV_DOCS } from '../config/generated';

const DOCS = ENV_DOCS;

const DAY = '2026-12-02';

/** Clients added after the first table, and the generic entry for every other MCP client, last. */
export const MORE_META: readonly ClientInfo[] = [
  {
    id: 'copilot-cli',
    label: 'GitHub Copilot CLI',
    verified: 'yes',
    source: DOCS.copilotCli,
    checked: DAY,
    caveat:
      'Which skill folders the CLI itself reads is not stated, the folders listed come from the general Copilot skills page.',
    skills: ['.github/skills/', '.claude/skills/', '.agents/skills/', '~/.copilot/skills/'],
    instructions: 'AGENTS.md or .github/copilot-instructions.md',
  },
  {
    id: 'amp',
    label: 'Amp',
    verified: 'yes',
    source: DOCS.amp,
    checked: DAY,
    caveat: 'The settings path on Windows is not documented.',
    skills: ['.agents/skills/', '~/.config/agents/skills/', '~/.agents/skills/'],
    instructions: 'AGENTS.md',
  },
  {
    id: 'crush',
    label: 'Crush',
    verified: 'partial',
    source: DOCS.crush,
    checked: DAY,
    caveat: `The MCP page shows the JSON form without naming the file. The configuration page names the crushrc file and its paths, see ${DOCS.crushConfig}. Skill and instruction folders are not documented.`,
    skills: [],
    instructions: '',
  },
  {
    id: 'qwen',
    label: 'Qwen Code',
    verified: 'yes',
    source: DOCS.qwen,
    checked: DAY,
    caveat:
      'The "qwen mcp add" command is not listed because the page does not say how arguments that start with a dash are passed. Whether AGENTS.md is read by default is not stated.',
    skills: ['.qwen/skills/', '.agents/skills/', '~/.qwen/skills/', '~/.agents/skills/'],
    instructions: 'QWEN.md (the file name is configurable)',
  },
  {
    id: 'droid',
    label: 'Droid (Factory)',
    verified: 'yes',
    source: DOCS.droid,
    checked: DAY,
    caveat:
      'The page shows an HTTP example, the stdio fields come from its field list. The "droid mcp add" command is not listed because its handling of dashes was not documented.',
    skills: ['.factory/skills/', '.agents/skills/', '~/.factory/skills/', '~/.agents/skills/'],
    instructions: 'AGENTS.md',
  },
  {
    id: 'kimi',
    label: 'Kimi CLI',
    verified: 'yes',
    source: DOCS.kimi,
    checked: DAY,
    caveat:
      'The location of the file on Windows and the lookup rules for AGENTS.md are not documented.',
    skills: ['.kimi/skills/', '.agents/skills/', '~/.kimi/skills/', '~/.agents/skills/'],
    instructions: 'AGENTS.md',
  },
  {
    id: 'roo',
    label: 'Roo Code',
    verified: 'yes',
    source: DOCS.roo,
    checked: DAY,
    caveat: 'The path of the global mcp_settings.json per OS is not documented.',
    skills: ['.roo/skills/', '.agents/skills/', '~/.roo/skills/', '~/.agents/skills/'],
    instructions: 'AGENTS.md in the workspace root',
  },
  {
    id: 'generic',
    label: 'Any other MCP client',
    verified: 'partial',
    source: DOCS.generic,
    checked: DAY,
    caveat:
      'This is the common MCP shape, not the page of one product. Key names, file formats and paths differ per client, check the documentation of your tool.',
    skills: [],
    instructions: '',
  },
];
