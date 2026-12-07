// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Prose of the generated how-to page for agents. */
export const AGENTS_DOC = {
  intro:
    'pnyx reaches an agent in three ways: the CLI with `--json` when the agent has a shell, the MCP server when it has not, and the skill that teaches either path. Every client below can start the MCP server. Several also load the skill. All of them run the same core, so a deck behaves the same everywhere.',
  connect:
    "Run `npx @pnyx/cli init` once per machine to connect the agents it finds. It runs the add command of each agent itself, never edits an agent's settings files, and prints the snippets below for agents without a verified add command. `npx @pnyx/cli doctor` repeats the check at any time.",
  generic:
    'Any other MCP client uses the [generic entry](#any-other-mcp-client), or run `npx @pnyx/cli mcp config generic`. A model or provider (DeepSeek, a local model, an LLM proxy) is configured in the agent, never in pnyx: pnyx calls no model and needs no key.',
  aider:
    'Aider has no entry here: its documentation describes no MCP client support. Use the CLI with `--json` from its shell instead.',
  verify:
    'Restart the client, then ask the agent: "List the pnyx tools." It should name {tools}. If it cannot, see [troubleshooting](#troubleshooting).',
  pin: 'Pin the version in the config (`@pnyx/cli@<version>`) once you rely on it. Without a version, npx runs the latest release.',
  skill:
    'To install the skill by hand, copy the folder `skills/pnyx` of the pnyx repository into one of the folders listed under each client. The plugin of Claude Code does this for you.',
  troubleshooting: [
    [
      'The agent finds no pnyx tools',
      'Restart the client fully. Run `npx -y @pnyx/cli mcp` in a terminal: it should wait for input without an error (stop it with Ctrl+C). Check `node --version`, pnyx needs Node 22.14 or newer.',
    ],
    [
      '`spawn npx ENOENT` or "command not found"',
      'Apps that start from the dock or the start menu do not see the PATH of your shell, which is how Node managers such as nvm work. Put the full path of `npx` into `command`, from `which npx` or `where npx`.',
    ],
    [
      '`pnyx init` does not run an add command on Windows',
      'Agents installed with npm are `.cmd` batch shims on Windows. Node cannot start those without a shell, and pnyx never builds a shell command line, so it does not start a `.cmd` or `.bat` file at all. `pnyx init` and `pnyx new --agent` say so in one line and show the exact command: run it in your own terminal. `pnyx doctor` marks the agent as "cannot run, shim", which is information and not a failure. The native installer of an agent usually provides an `.exe`, which pnyx starts directly. Names are looked up on `PATH` with the extensions of `PATHEXT`. An editor in `VISUAL` or `EDITOR` follows the same rule: a `.cmd` editor such as `code.cmd` is not started, Notepad opens instead, so use the `.exe` or set `EDITOR` to its full path.',
    ],
    [
      'The first start is slow or fails',
      'npx downloads the package once. Behind a company registry set it first (`npm config set registry <url>`).',
    ],
    [
      '`E_MCP_NO_BROWSER`',
      'Slide images, the browser lint and PDF export need Chromium. Run `npx -y @pnyx/cli doctor` and run the install line it prints. Without a browser the other tools keep working.',
    ],
    [
      'A path is refused as outside the root',
      'The server works inside the folder the client started it in, or in `PNYX_MCP_ROOT`. Open the client in the project folder, or set the variable in the `env` of the server entry.',
    ],
    [
      'The agent wants to change the theme or raise trust',
      'That is by design. Both need your agreement, the agent then repeats the call with `allowThemeChange` or `confirmTrust`. `PNYX_MCP_MAX_TRUST` sets the highest level the server allows at all, and it is `strict` until you set it in the client config.',
    ],
    [
      '`E_FILE_HEADER_EXPECTED` or `E_FILE_KIND_MISMATCH` in a theme, template or layout file',
      'These files are `.pnyx` files and start with the two lines `pnyx: theme` (or `template`, `layout`) and `v: 1`. Add them. See [pnyx files](../reference/pnyx-files.md).',
    ],
  ],
} as const;
