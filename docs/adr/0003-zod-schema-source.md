# 0003: Zod as the schema source

Status: Accepted

## Context

The format is validated in the parser, in MCP tool inputs and in editor tooling. Separate definitions would drift.

## Decision

A Zod 4 schema in `packages/core` is the single source of truth. Theme and template schemas follow the same rule. JSON Schema files for editor autocomplete are generated from it. Hard limits on text length, items per card and slide count are part of the schema, and errors carry the slide number, the field path and a suggested fix.

## Consequences

- Zod is the one runtime dependency of the core. This ADR is the approval that AGENTS.md requires.
- Limits in the schema give layouts a known maximum, so renderers do not need overflow handling for valid decks.
- Generated JSON Schemas are build output and are not edited by hand.
