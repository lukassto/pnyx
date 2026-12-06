# 0008: Skill, CLI and MCP distribution

Status: Accepted

## Context

Agents differ in what they can run. Some have a shell, some only MCP, some load skills.

## Decision

The core is shipped through npm first. Everything lives in the `@pnyx` npm scope, because the unscoped name `pnyx` belongs to an unrelated package. `@pnyx/cli` holds the CLI, installs the `pnyx` command and serves `pnyx mcp`. `@pnyx/core`, `@pnyx/render` and `@pnyx/runtime` are libraries. The agent skill in `skills/pnyx` prefers the CLI with `--json` and falls back to MCP.

Secondary channels: a template repository for new deck projects, a Claude Code plugin with a marketplace entry that bundles the skill and an `.mcp.json` running `npx -y @pnyx/cli mcp`. An AGENTS.md is generated into new deck projects.

The MCP registry entry (`server.json`) and the `.mcpb` bundle in `mcpb/` use the same npm package. Binaries, Docker images and PyPI packages are not offered.

## Consequences

- Docs for the format, the CLI and the MCP tools live in `docs/reference/`, and the skill links to them instead of repeating them.
- The published packages share one version through release-please. Each needs its own npm trusted publisher, see [how releases work](../how-to/release.md).
- The skill must stay short, because it competes for context.
