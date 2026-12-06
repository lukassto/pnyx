# Migrate a deck

Older files keep working: every command reads them in memory. Migrate when you want the files on disk in the current format. The model is in [upgrading](../explanation/upgrading.md), the versions in [versions](../reference/versions.md).

## See what needs upgrading

```sh
pnyx migrate --check
```

Exit code 1 and `E_CLI_MIGRATE_NEEDED` when at least one file is on an older format, 0 otherwise. It looks at `deck.md`, `pnyx.config.yaml`, `theme.pnyx`, `template.pnyx`, `layout.pnyx`, `<deck>.marks.pnyx` and every other `.pnyx` file. Pass a file or folder to look at less. While every file is on the first format version, there is nothing to upgrade and the command reports that.

## Look at the changes

```sh
pnyx migrate --dry-run
```

Prints the line diff of every file and writes nothing.

## Write them

```sh
pnyx migrate --write
```

For each file it keeps a backup `<file>.bak-<UTC>`, for example `deck.md.bak-20261202T153000Z`, next to it, then replaces the file atomically. It asks on the terminal first. Without a terminal it refuses with `E_CLI_NEEDS_TERMINAL`, unless you pass `--yes`.

Run it yourself. An agent session is refused for `--write`, see [agent denials](../agents/denials.md).

## A file with a newer format

`E_CLI_FORMAT_NEWER` or `E_SCHEMA_VERSION_UNSUPPORTED` names the file, its version and the version this pnyx supports. Nothing is written. Update pnyx ([update](update.md)) or restore the file from a backup.

## Undo

Copy the `.bak-<UTC>` file back over the file, see [roll back](roll-back.md).
