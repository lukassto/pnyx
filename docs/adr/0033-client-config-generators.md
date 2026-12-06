# 0033: Client configurations come from one table

Status: Accepted

## Context

pnyx has to start in many clients: Claude Code, Claude Desktop, Codex, VS Code with Copilot, Cursor, Windsurf, Zed, Gemini CLI, Hermes Agent, Cline, Continue, Goose, OpenCode, the JetBrains tools, GitHub Copilot CLI, Amp, Crush, Qwen Code, Droid, Kimi CLI and Roo Code, plus a generic entry (`generic`, alias `any`) for every other MCP client. Each has its own file, format (JSON, TOML, YAML), key names, install link and skill folders, and they change. Config snippets copied by hand into several pages drift, and a wrong snippet costs the reader an afternoon.

## Decision

`@pnyx/app/clients` holds one pure module: a table of what is known about each client (label, official source, date read, what is unverified, skill folders, instruction file) and one generator per client that turns a server spec into snippets. A snippet is text with a kind (`json`, `toml`, `yaml`, `shell`, `url`, `markdown`) and a note on where it goes. The module does no file access.

The page `docs/how-to/use-with-agents.md` is generated from this table, including a closing table of what was verified, when and where. A fixture test pins the output for each client, and tests parse every JSON and YAML snippet and decode every install link.

A snippet is marked `partial` or `no` when the shape was not read on an official page or the command was not run. The caveat is printed in the page. Nothing is guessed silently.

The CLI prints the snippets with `pnyx mcp config <client>`. It writes only with `--output <path>` to a path the person confirmed, and never into the settings or hook files of Claude or of another agent. See the request in the [MCP tools reference](../reference/mcp-tools.md).

## Consequences

- A change in a client's format is one edit in one place, plus a fixture update.
- The reader sees how sure each line is.
- A new client is a table row, a generator and a fixture. A client whose shape cannot be read on an official page gets no row, the generic entry covers it.
- Install links for VS Code, Cursor and Goose are generated, so they cannot go stale against the server entry.
- Writing config files for the person was rejected: a wrong write into an agent's own settings is hard to notice and hard to undo.
