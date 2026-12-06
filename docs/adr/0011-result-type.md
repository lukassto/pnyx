# 0011: A Result type for expected failures

Status: Accepted

## Context

A deck can be wrong in many expected ways: bad YAML, a field over its limit, a missing image. Exceptions for these make callers forget to handle them and make MCP and CLI output inconsistent.

## Decision

Functions that can fail in expected ways return `{ ok: true, value } | { ok: false, error }`. Exceptions are only for bugs, such as a broken invariant. The error is a value with a code, a message from the catalog, a slide number when there is one, a field path and a fix hint.

## Consequences

- The type system forces callers to handle failure.
- The CLI maps errors to exit codes and `--json`, and the MCP server maps them to tool errors, from the same value.
- Third-party code that throws is wrapped at the port boundary.
