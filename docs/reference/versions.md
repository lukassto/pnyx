# Versions

Every file type carries its own format version, independent of the package version. A release can leave a format at the same version for a long time. The policy is in [compatibility](compatibility.md).

## What carries which version?

| What | Where it lives | Current | Newer than supported | Migration |
| --- | --- | --- | --- | --- |
| Package | `version` of each `@pnyx/*` package | see `pnyx --version` | not applicable | none |
| Deck | `schemaVersion` in the `deck.md` frontmatter | 1 | refused by every command (`E_SCHEMA_VERSION_UNSUPPORTED`, `E_CLI_FORMAT_NEWER` in `migrate`) | none |
| Config | `version` in `pnyx.config.yaml` | 1 | refused (`E_CLI_FORMAT_NEWER`) | none |
| Theme | `v` in the header of `theme.pnyx` | 1 | refused | none |
| Template | `v` in the header of `template.pnyx` | 1 | refused | none |
| Layout | `v` in the header of `layout.pnyx` | 1 | refused | none |
| Marks file | `v` in `<deck>.marks.pnyx` | 1 | refused (`E_FILE_VERSION_UNSUPPORTED`) | none |
| Batch and settings files | `v` in any other `*.pnyx` file | 1 | refused (`E_FILE_VERSION_UNSUPPORTED`) | none |
| Built page data | `v` in the `pnx-data` element | 1 | the page runs its own embedded runtime | none, rebuild |
| Sync protocol | `v` in every message | 1 | the receiver drops the message | none |
| Session file | `v` in `.pnyx/session.pnyx` | 1 | ignored | none, written again by the server |
| Skill | `pnyx-cli` range comment in `SKILL.md` | a CLI range | `pnyx doctor` warns | none |

All `.pnyx` files share one container, see [pnyx files](pnyx-files.md). A `deck.md` without `schemaVersion` counts as the current version. A `.pnyx` file needs its header, see [pnyx files](pnyx-files.md#the-container).

## Who checks what?

- Every command reads an older format version in memory through a chain of small steps. No action is needed.
- `pnyx migrate` writes the upgrade to disk, see [migrate a deck](../how-to/migrate-a-deck.md).
- `pnyx doctor` lists the format versions it finds (checks `format.*`) and fails on a newer one.
- The sync protocol and the page data are not migrated. A built deck embeds the runtime that reads its own data, and two pages of one build always speak the same protocol version.
