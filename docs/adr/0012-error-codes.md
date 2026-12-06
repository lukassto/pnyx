# 0012: Stable error codes and generated reference

Status: Accepted

## Context

Agents and scripts need to react to errors without parsing sentences. People need one place that lists every error.

## Decision

Every error has a stable code with a family prefix: `E_PARSE_*`, `E_SCHEMA_*`, `E_LINT_*` and `E_FS_*`. The code, the slide number, the field path and the fix hint appear the same way in CLI output, in `--json` and in MCP errors. The page `docs/reference/error-codes.md` is generated from the message catalog, and so are the CLI help pages and the MCP tool tables. CI runs `pnpm docs:drift` and fails when a generated page differs from its source.

## Consequences

- A code is never reused for another meaning. Removing one needs a deprecation note for one minor release.
- Docs for these facts cannot drift from the code.
- Changing a message needs a regenerate step, which the script performs.
