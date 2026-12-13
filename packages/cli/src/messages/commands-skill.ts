// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { CommandDef } from '../commands/types';

export const COMMAND_SKILL_INSTALL: CommandDef = {
  name: 'skill install',
  summary: 'Copy the pnyx skill into the skill folder of an agent.',
  description:
    'The skill ships inside the npm package, so this needs no network and no clone of the repository. It copies the files into the skill folder that the agent documents: the user folder (such as ~/.claude/skills) for every project, or the project folder (such as .claude/skills). By default the project scope is used inside a pnyx project and the user scope elsewhere. A record file next to the skill holds the version and a hash. A folder that pnyx did not install, or that was edited since, is replaced only with --force. Running it again with the same skill changes nothing. An agent session may only use --dry-run. Claude Code can also install skill and server together with the plugin, see docs/how-to/use-with-agents.md.',
  args: [],
  options: [
    {
      name: 'agent',
      type: 'string',
      value: 'name',
      summary:
        'The agent: an id of `pnyx mcp config`, or the command name such as claude. Required.',
    },
    {
      name: 'scope',
      type: 'string',
      value: 'user|project',
      summary: 'user: the skill folder in your home folder. project: the folder in this project.',
    },
    {
      name: 'force',
      type: 'boolean',
      summary: 'Replace a skill folder that pnyx did not install.',
    },
    { name: 'dry-run', type: 'boolean', summary: 'Say what would be copied, change nothing.' },
  ],
  examples: [
    'pnyx skill install --agent claude-code',
    'pnyx skill install --agent codex --scope project',
    'pnyx skill install --agent claude --dry-run',
  ],
  json: '{ agent, label, scope, path, fileCount, status, hash }',
};
