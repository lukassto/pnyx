// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { CommandDef } from '../commands/types';

export const COMMAND_INIT: CommandDef = {
  name: 'init',
  summary: 'Connect the agents on this machine to pnyx. Run it once.',
  description:
    'One-time setup per machine. It finds the coding agents on PATH (Claude Code, Codex, Gemini CLI, Hermes, OpenCode, VS Code, Cursor, Copilot CLI, Amp, Kimi CLI, Qwen Code, Droid), shows the exact command it would run for each, asks once and then runs the add command of each agent itself. It never runs an add command that asks questions. Where an agent has no documented, verified add command, it prints the snippet of `pnyx mcp config <id>` and says so, or, with --write or a yes in a terminal, edits the MCP config file of that agent: it shows the diff first, keeps a backup copy beside the file, changes only the pnyx entry, keeps every other key and comment, and refuses a file it cannot parse. With --write this also replaces the add command of an agent that has a documented file (Codex, Gemini CLI, Hermes, Cursor, Qwen Code). The agents are given `pnyx mcp` when a `pnyx` of this version is on PATH, otherwise `npx -y @pnyx/cli mcp`, which checks the npm registry at every start, so `npm install --global @pnyx/cli` is recommended. Afterwards it checks in three separate steps: the server of this install starts and lists the eight tools, the registered command itself starts as an MCP server and lists them, and every agent with a list command shows the entry. An agent with no list command is reported as not verified with the agent. It then offers to install the skill (--skill, --no-skill, see `pnyx skill install`) and the browser for render and lint (--with-browser: Playwright and Chromium, about 150 MB, only for a global install), and ends with the command that makes each agent load pnyx. The same check runs in `pnyx doctor`. On Windows an agent installed with npm is a `.cmd` batch shim. pnyx never starts a `.cmd` or `.bat` file: init and doctor say in one line that the agent is a shim and show the command to run in your own terminal, and doctor marks the check as "cannot run, shim" without failing. The native installer of the agent usually provides an `.exe`, which starts directly. Running it again reports "already connected". No question is asked without a terminal, in CI or in an agent session unless --yes is given, and an agent session may only use --dry-run. Use `pnyx new` to create a deck.',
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
      name: 'write',
      type: 'boolean',
      summary:
        'Edit the MCP config file of every found agent that has a documented one, instead of running its add command. Shows the diff, keeps a backup, needs --yes or a yes in a terminal.',
    },
    {
      name: 'skill',
      type: 'boolean',
      summary:
        'Install the pnyx skill into the user skill folder of each found agent without asking.',
    },
    {
      name: 'no-skill',
      type: 'boolean',
      summary: 'Do not offer the skill.',
    },
    {
      name: 'with-browser',
      type: 'boolean',
      summary:
        'Install playwright-core and Chromium (about 150 MB, into your Playwright cache) for render and lint. Runs npm only for a global install of pnyx, otherwise prints the commands.',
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
    'pnyx init --write --skill',
    'pnyx init --remove',
  ],
  json: '{ mode, missing, plan: [{ id, label, command }], command: { line, source }, notes, outcomes: [{ id, label, status, command, detail, file, diff, backup }], confirmed, asked, server: { ok, toolCount, detail }, registeredCommand: { command, check }, registered: [{ id, label, registered, file }], skill: [{ id, label, status, path, detail }], browser: { status, detail }, reload: [{ id, label, command }] }',
};
