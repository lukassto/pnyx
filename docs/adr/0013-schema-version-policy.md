# 0013: Schema version policy

Status: Accepted

## Context

Decks are files that outlive the tool version that wrote them. The format will change.

## Decision

The frontmatter holds `schemaVersion: 1`. Each format change that is not backward compatible raises it. Migrations are pure functions from one version to the next, tested with fixtures and round-trip tests. A deck with a newer version than the tool supports fails with a clear error that names both versions. A deprecated field keeps working for one minor release and produces a warning.

## Consequences

- Old decks keep working through migrations.
- Agents learn the current version from the layout catalog and schema files.
- Every version bump needs fixtures and a migration test.
