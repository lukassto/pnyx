# Compatibility

What stays the same between versions, what may change before 1.0, how a change is announced, and how to go back. Which file carries which version is in [versions](versions.md). The reasons are in [design decisions](../explanation/design-decisions.md#updates-and-compatibility).

## What is stable

These change only in a major version, or before 1.0 after the announcement described below.

- CLI command names, the flags that [the CLI reference](cli.md) lists, and their exit codes.
- The field names of `--json` output.
- One name per concept across flags, config keys, `PNYX_*` variables, `--json` fields and MCP fields: `output` for the build folder (`--output`, `output`, `PNYX_OUTPUT`), `request` for the brief request (`--request`, `brief.request`, MCP `request`), `files` always `[{ path, bytes }]`, counts as `<noun>Count`. A flag name has one meaning: `--write` is the boolean of `migrate`, `--output` is the path option everywhere else.
- Config keys of `pnyx.config.yaml` and `PNYX_*` environment variable names.
- The `deck.md` frontmatter fields and the slide type names.
- Error codes. A code is never removed or repurposed, see [error codes](error-codes.md).
- MCP tool names, input and output schemas, annotations, resource URIs and prompt names, see [MCP tools](mcp-tools.md).
- Theme tokens (`--pnx-*` custom properties), layout names and slot names.
- The `theme.pnyx`, `template.pnyx` and `layout.pnyx` formats and the names of the built-in themes.
- The messages of a sync protocol version, see [sync protocol](sync-protocol.md).

## What may change before 1.0

- The wording of messages, hints and the help text.
- Visual details of built-in themes and layouts. The golden markup tests move with them.
- Flags that no page of this documentation lists.
- Runtime internals: the script and style strings, class names that do not start with `pnx-`, and the size budgets.

## How a change is announced

- Every breaking change appears in the changelog with the commit type `!`.
- A change to a file format ships with a migration step. Older files keep working without any action, see [migrate a deck](../how-to/migrate-a-deck.md).
- New optional fields keep `schemaVersion: 1` when their absence renders exactly as before, such as `layers`, `brand.slideNumber` and the flow fields of `steps`. An older tool refuses a deck that uses them with `E_SCHEMA_UNKNOWN_FIELD`, it never renders it differently. The version rises only when a field is renamed or removed.
- A key, flag, tool, field or code that goes away stays for at least one minor release. Before the first release, names were renamed outright, without aliases.
- MCP changes are additive: new optional input fields, new output fields. A rename keeps the old name as an alias for one minor release.
- A lint rule added later starts as a warning for one minor release before it can become an error.

## Built decks keep working

A built deck is static and self-contained: the runtime and the renderer output are embedded. A deck built by any version opens in a browser unchanged, with no network and no pnyx installed. Rebuilding with a newer version can change visuals only within the golden policy and never drops content. `pnyx doctor` (check `build.versions`) tells when the last build came from an older renderer.

## Skill and plugin versions

`skills/pnyx/SKILL.md` declares the CLI versions it works with in the `pnyx-cli` range comment, for example `">=0.1.0 <1.0.0"`. `pnyx doctor` warns when the installed CLI is outside the range (check `skill.version`).

## Roll back

Pin the previous version (`npx -y @pnyx/cli@x.y.z`, or the lockfile of the project) and restore the files from the `.bak-<UTC>` backups that `pnyx migrate --write` made. Formats move forward only, and an older pnyx refuses a file with a newer format version and says so. The steps are in [roll back](../how-to/roll-back.md).

## Contract tests

The promises above are checked by tests, not by review alone.

- **`tests/upgrade/`** holds committed fixtures from every released format version. Format version 1 is the first one, so nothing older exists yet: a synthetic batch file that moves from version 1 to 2 keeps the upgrade machinery tested. The tests run `migrate --check` and `--write`, compare the result with the expected canonical file, and build each released fixture with the current renderer to check that it validates and still contains all text and notes.
- **`contracts/`** holds snapshots generated from the code: `cli-commands.json`, `mcp-tools.json`, `error-codes.json`, `tokens.json` and `exports.json`. `scripts/compat.mjs` compares the working tree with the snapshots of the last release (or the committed baseline). It fails on a removed or renamed command, flag, tool, error code, token or export, on an input schema that gains a required field, on a narrowed enum, and on a changed output field name. Additive changes pass. `node scripts/compat.mjs --update` rewrites the snapshots.
- **`tests/installer`** packs every package, installs the tarballs into a clean project with npm and with pnpm, and runs `pnyx doctor --json`, `new`, `build`, `validate` and an MCP `tools/list`.
- **CI job `compat`** runs the comparison on every pull request.

### How do I accept an intentional break?

Bump the major version (before 1.0, announce it), write the change into the changelog with `!` in the commit type, then run `node scripts/compat.mjs --update` and commit the new snapshots in the same pull request. A reviewer sees the removed entries in the diff of `contracts/`.
