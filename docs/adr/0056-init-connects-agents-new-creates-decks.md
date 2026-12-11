# 0056: init connects agents, new creates decks

Status: Accepted

## Context

`pnyx init` used to be a wizard that created a deck folder, asked who builds it, probed the machine for agents and could write a project `.mcp.json`. That mixed two jobs with different lifetimes: setting up a machine once, and starting a deck many times. Choosing "what do you have" in every wizard run was slow, and the agent step was the most confusing one.

## Decision

- `pnyx init` is machine setup, run once. It finds the agents on PATH (the table in `packages/app/src/connect`), shows the exact command for each, asks one question (default yes, `--yes` skips it, `--dry-run` only prints, `--agent <id>` limits it, `--remove` disconnects) and runs the agent's own add command through a port: an argv array, no shell, a time limit, stderr shown on failure.
- It never edits an agent's settings or hook files, as in [ADR 0033](0033-client-config-generators.md). An agent gets an add command in the table only when an official page shows it and it asks no question. Every other agent gets the snippet of `pnyx mcp config <id>`, with the reason.
- It is idempotent: a list command, where the agent has one, says whether pnyx is registered. Without it, a failed add that says the entry exists counts as connected.
- Afterwards an automatic check starts this install's MCP server, does `initialize` and `tools/list`, expects the eight tools and asks each agent with a list command whether pnyx is registered. `pnyx doctor` has the same check in its agents group. Nothing runs in the background and nothing uses the network.
- In an agent session `init` is refused unless it is a dry run, see [ADR 0045](0045-agent-session-guard.md).
- `pnyx new [name]` creates the deck folder: title, topic, look. It has no agent step and writes no `.mcp.json`. It ends with a prompt that names no product, copies it to the clipboard through a port in a terminal only, and keeps `--agent` as the explicit opt-in for a direct hand-off.
- There is no alias for the old `init <dir>`. The package is unpublished, so the name was renamed outright. The MCP tool `deck_init` was renamed to `deck_new` the same way, so the tool and the command that create a deck share a name.

## Update 2026-12-11: init may edit an MCP config file, and installs the skill

The promise "it never edits an agent's settings or hook files" is narrowed. The rest of this record stays as it was decided.

- `pnyx init --write`, or a yes in a terminal to a shown diff, edits the MCP config file of an agent that has a documented file (a table of user-level files in `packages/app/src/connect/config-targets.ts`, JSON, YAML and TOML). It changes only the pnyx entry, keeps every other key and comment (JSON is written again with its own indentation), keeps a backup copy beside the file (`<file>.bak-<UTC time>`), replaces the file by a rename, reads it back, and refuses a file it cannot parse with `E_CONNECT_WRITE_PARSE`. `--yes` alone never edits a file. It still never runs an add command that asks questions, and `mcp config --output` still refuses settings and hook files.
- `pnyx skill install --agent <id> [--scope user|project]` copies the skill from inside the npm package into the skill folder the client table documents. `init` offers it (`--skill`, `--no-skill`). Like `init`, it is refused in an agent session except as a dry run.
- The agents get `pnyx mcp` when a `pnyx` of the running version is on PATH, otherwise `npx -y @pnyx/cli mcp`, with a note that npx checks the registry at every start.
- The check has three levels that are reported apart: the entry is present, the server starts and lists the eight tools (this install's server, and the registered command started as an agent would), and "not verified with the agent" for agents without a list command.
- `init --with-browser` installs `playwright-core` and Chromium with npm only for a global install of pnyx, after a yes, and says what it downloads.

## Consequences

- Creating a deck needs no machine knowledge, and connecting agents happens once.
- A new agent is one table row with its source page. Agents without a verified add command stay print-only until a page documents one.
- The check starts a child process for about a second. The CLI bundle budget went from 90 kB to 96 kB for the connect module (gzip, `.size-limit.json`).
