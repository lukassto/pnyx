# Upgrading

How `update`, `migrate` and roll back fit together, and why none of them runs by itself. The steps are in [update](../how-to/update.md), [migrate a deck](../how-to/migrate-a-deck.md) and [roll back](../how-to/roll-back.md). The promises are in [compatibility](../reference/compatibility.md).

## Two separate things change

The **program** is the npm package, with a version. The **files** are your decks, config, themes and marks, each with its own format version, see [versions](../reference/versions.md). A new program can leave every format as it was. A new format always comes with a migration step.

## Why is `update` only advice?

pnyx is an npm package, so it cannot replace itself the way a single binary can, and it should not. `pnyx update --check` asks the registry once, shows the changelog between your version and the latest, marks security entries, and prints the exact command for how pnyx was installed: npx, a local dev dependency (with the package manager of the project), a global install, the Claude Code plugin or an MCP bundle. You run that command.

There is no background process, no scheduled check, no start-up check, no telemetry and no counter. Knowing that a newer version exists is opt-in: `pnyx update --check` or `pnyx doctor --update-check`. The request carries nothing but the package name. Background checks like those of `update-notifier` are rejected in [ADR 0040](../adr/0040-updates-are-explicit.md).

An agent cannot run `pnyx update`, because a tool that changes the version of the tool is the person's decision, see [agent safety](../agents/safety.md).

## Why is reading old files free but writing not?

Every command reads an older format in memory through a chain of small pure steps, so an old deck builds with a new pnyx without any action. `pnyx migrate --write` is the only command that rewrites files to the new format. It shows a diff, keeps `<file>.bak-<UTC>` next to each file, replaces the file atomically and asks on the terminal. Until you run it, an older pnyx can still read the file.

A file with a newer format than the installed pnyx understands is refused with a message that names the file, its version and the supported version. pnyx never guesses.

## What happens to built decks?

Nothing. A built deck is static and carries its own runtime. Rebuild it to get a newer runtime, `pnyx doctor` tells when a build is older than the installed renderer.

## How do I go back?

Pin the earlier version and restore the files from the backups. After `migrate --write` both steps are needed, because an older pnyx refuses the newer format. See [roll back](../how-to/roll-back.md).
