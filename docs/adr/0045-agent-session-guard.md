# 0045: Agent session guard

Status: Accepted

## Context

Agents run the CLI. Three commands change the machine beyond the deck: they update pnyx, rewrite files in bulk or write a client config. An agent that reads a prompt injection should not be able to run them in the same breath.

## Decision

- Four commands are refused in an agent session with `E_CLI_AGENT_SESSION`: `update` without `--check`, `migrate --write`, `mcp config --output` and `init` without `--dry-run`. Read-only variants stay allowed.
- A session is detected from environment variables that clients set in the shell they start. The list is `APP_DEFAULTS.agent.markers` in `packages/app/src/config/defaults.ts` and is documented in [agent safety](../agents/safety.md). A marker counts when it is set and not empty, `0` or `false`.
- This is a second line of defence, not a boundary. The permission system of the client is the first. A process can unset a marker, and a client without a marker is not detected.
- The person at the keyboard overrides it on purpose with `PNYX_ALLOW_IN_AGENT_SESSION` in the environment.
- pnyx never writes into Claude or other agent settings or hook files. `mcp config --output` refuses those paths, creates only new files and never overwrites.
- The skill and the agent docs tell agents never to set the override and what to say to the person.

## Update 2026-12-11

- `pnyx skill install` without `--dry-run` is refused too, so five commands are guarded. The line "pnyx never writes into Claude or other agent settings or hook files" now reads: `mcp config --output` refuses those paths and never overwrites, and `init --write` edits only the pnyx entry of an MCP config file, with a shown diff and a backup, see [ADR 0056](0056-init-connects-agents-new-creates-decks.md#update-2026-12-11-init-may-edit-an-mcp-config-file-and-installs-the-skill).

## Consequences

- A new client needs one line in the marker list and a doc update.
- The guard can be bypassed by anyone who controls the shell environment. That is stated in [what we do not stop](../explanation/what-we-do-not-stop.md).
- Refusals teach the agent the right path: ask the person, in a message with the command.
