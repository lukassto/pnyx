# 0042: Format versioning for all files

Status: Accepted

Related: Extends [0013](0013-schema-version-policy.md).

## Context

0013 versions the deck. Other files change too: the config, themes, templates, layouts, the marks file. They outlive the package version just as decks do, and an old file next to a new tool needs a defined result.

## Decision

- Every file type carries its own format version, independent of the package version: `schemaVersion` in `deck.md`, `version` in `pnyx.config.yaml`, `v` in the header of `theme.pnyx`, `template.pnyx` and `layout.pnyx`, `v` in the marks file. The table is in [versions](../reference/versions.md).
- A migration is a chain of small pure steps, one per version, each with fixtures. Every command reads an older file through the chain, in memory.
- A file newer than the tool supports is refused by every command, with a message that names the file, its version and the supported version. Nothing is guessed.
- `pnyx migrate` writes the upgrade: it shows a diff, keeps a backup `<file>.bak-<UTC>` next to the file, replaces the file atomically, and asks on the terminal. `--check` writes nothing and exits 1 when something needs upgrading, `--dry-run` shows the diff only.
- A file without its version key counts as the current version.
- The sync protocol and the page data carry `v` too. They are not migrated, because a built page embeds the runtime that reads its own data.

## Consequences

- A new format version needs a step, fixtures and a round-trip test, for every file type.
- The steps for config, theme, template, layout and marks files are empty at version 1. The table in `services/formats.ts` is where a step is added.
- Roll back needs the backups, because formats only move forward.
