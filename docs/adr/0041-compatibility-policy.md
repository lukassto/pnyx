# 0041: Compatibility policy

Status: Accepted

## Context

Agents, scripts, MCP clients and saved decks depend on names that pnyx publishes. A rename breaks them without any error in the tool itself. People and agents need to know what they can rely on before 1.0, when the project is young.

## Decision

The surface that stays stable until a major version, or before 1.0 until after the announcement, is: CLI command names, documented flags and exit codes, `--json` field names, config keys and `PNYX_*` names, `deck.md` fields and slide type names, error codes (never removed or repurposed), MCP tool names, schemas, annotations, resource URIs and prompt names, `--pnx-*` tokens, layout and slot names, the theme, template and layout file formats, built-in theme names and the sync messages of one protocol version.

What may change before 1.0: message wording, visual details of built-in themes and layouts, undocumented flags and runtime internals.

Every breaking change appears in the changelog with `!`. A name that goes away stays for at least one minor release and `doctor` warns while it is used. MCP changes are additive, and a rename keeps an alias for one minor release. A lint rule added later starts as a warning for one minor release. Built decks are static and self-contained, so they keep working whatever version made them.

The full list is in [compatibility](../reference/compatibility.md).

## Consequences

- Removing something takes two releases, which slows cleanups on purpose.
- Visual changes to themes are allowed, so golden tests move with them. Content is never dropped.
- The promise is only as good as its tests, see [0043](0043-contract-tests.md).
