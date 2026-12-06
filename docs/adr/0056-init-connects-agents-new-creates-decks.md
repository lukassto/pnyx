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

## Consequences

- Creating a deck needs no machine knowledge, and connecting agents happens once.
- A new agent is one table row with its source page. Agents without a verified add command stay print-only until a page documents one.
- The check starts a child process for about a second. The CLI bundle budget went from 90 kB to 96 kB for the connect module (gzip, `.size-limit.json`).
