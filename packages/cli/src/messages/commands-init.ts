// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { CommandDef } from '../commands/types';

export const COMMAND_INIT: CommandDef = {
  name: 'init',
  summary: 'Connect the agents on this machine to pnyx. Run it once.',
  description:
    'One-time setup per machine. It finds the coding agents on PATH (Claude Code, Codex, Gemini CLI, Hermes, OpenCode, VS Code, Cursor, Copilot CLI, Amp, Kimi CLI, Qwen Code, Droid), shows the exact command it would run for each, asks once and then runs the add command of each agent itself. It never edits the settings or hook files of an agent. Where an agent has no documented, verified add command, it prints the snippet of `pnyx mcp config <id>` and says so. Afterwards it starts the pnyx MCP server, does the initialize and tools/list handshake and expects the eight tools, and asks every agent with a list command whether pnyx is registered. The same check runs in `pnyx doctor`. On Windows an agent installed with npm is a `.cmd` batch shim. pnyx never starts a `.cmd` or `.bat` file: init and doctor say in one line that the agent is a shim and show the command to run in your own terminal, and doctor marks the check as "cannot run, shim" without failing. The native installer of the agent usually provides an `.exe`, which starts directly. Running it again reports "already connected". No question is asked without a terminal, in CI or in an agent session unless --yes is given, and an agent session may only use --dry-run. Use `pnyx new` to create a deck.',
  args: [],
  options: [
    {
      name: 'agent',
      type: 'string',
      value: 'id',
      summary:
        'Only this agent: claude-code, codex, gemini, hermes, opencode, vscode, cursor, copilot-cli, amp, kimi, qwen or droid.',
    },
    {
      name: 'yes',
      short: 'y',
      type: 'boolean',
      summary: 'Connect without asking, for a run without a terminal.',
    },
    {
      name: 'dry-run',
      type: 'boolean',
      summary:
        'Print what was found and the commands, change nothing. Allowed in an agent session.',
    },
    {
      name: 'remove',
      type: 'boolean',
      summary: "Disconnect: run the agent's own remove command, or print the steps by hand.",
    },
  ],
  examples: [
    'pnyx init',
    'pnyx init --dry-run',
    'pnyx init --agent claude-code --yes',
    'pnyx init --remove',
  ],
  json: '{ mode, missing, plan: [{ id, label, command }], outcomes: [{ id, label, status, command, detail }], confirmed, asked, server: { ok, toolCount, detail }, registered: [{ id, label, registered }] }',
};
