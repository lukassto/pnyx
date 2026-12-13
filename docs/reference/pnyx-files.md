# Pnyx files

pnyx keeps its own data and its design files in files with the extension `.pnyx`. A header at the top names the kind of the file and its version, so a tool knows what it holds without looking at the file name. Files that tools write (marks, session, batch, settings, presenter-layout) are JSON. Files that people write (theme, template, layout) are YAML, so they take comments and need few quotes. The body of every `.pnyx` file is read as YAML 1.2, and JSON is valid YAML, so one parser reads all of them. This page owns the container format. The reasons for each kind are in the pages that use it.

## The container

```json
{
  "pnyx": "marks",
  "v": 1,
  "deck": "b01ef8ff80a9",
  "marks": []
}
```

- `pnyx` is the kind, `v` the format version of that kind. Both are required and come first. In a YAML file they are the first two lines: `pnyx: theme` and `v: 1`.
- The payload keys follow, in a fixed order per kind. Keys that the kind does not list come after, sorted.
- UTF-8, LF line ends, two spaces of indent, one final newline. pnyx writes exactly this, so a file under version control only changes when its content does. Comments are lost when pnyx writes a file again, so only the commands that create a file write it (`pnyx theme new`, `pnyx theme import`, `pnyx template save`, `pnyx layout new`, `pnyx init`). A file you edited is never rewritten, except by `pnyx migrate --write`, which changes the header and nothing else.
- The YAML body uses the core schema of YAML 1.2, so `no` and `on` stay text. Anchors, aliases, custom tags and duplicate keys are refused.
- A kind that pnyx does not know gives `E_FILE_KIND_UNKNOWN`. A `v` newer than this pnyx reads gives `E_FILE_VERSION_UNSUPPORTED`. A payload that breaks its schema gives `E_FILE_PAYLOAD_INVALID` with the file path and the field. Text that is not JSON gives `E_FILE_NOT_JSON`, text that is not YAML `E_FILE_NOT_YAML`, a missing header `E_FILE_HEADER_MISSING`. When the command knows which kind it needs, a missing header gives `E_FILE_HEADER_EXPECTED` with the two lines to add, and a header of another kind gives `E_FILE_KIND_MISMATCH`. See the [error codes](error-codes.md#data-file-errors).
- An older `v` is upgraded in memory by small steps. `pnyx migrate` writes the upgrade, see [versions](versions.md).

## Kinds

| Kind | File | Written by | Payload |
| --- | --- | --- | --- |
| `marks` | `<deck>.marks.pnyx` | `pnyx dev`, from the speaker page | `deck?`, `title?`, `marks`: a flat list of pins, boxes and ideas with `id`, `n`, `kind`, `slideId`, `x`, `y`, `x2`, `y2`, `text?`, `done`, `ref?` |
| `session` | `.pnyx/session.pnyx` | `pnyx dev` and `pnyx serve`, mode 0600 | `port`, `token`, `pid`, `lan`. Holds a token: never commit it. |
| `batch` | any `*.pnyx` you write | you or an agent, for `pnyx apply` | `operations`, `dryRun?`, `confirmTrust?`, as in the [format reference](format.md) |
| `settings` | `pnyx-settings.pnyx` | the speaker page, "export settings" | `profile` (`laptop`, `projector`, `custom`) and `values`, the settings of the [presenter settings](presenter-settings.md#export-and-import) by id. The JSON Schema of the container names the six look ids `markColor`, `boxWidth`, `pointerStyle`, `pointerTone`, `pointerSize` and `pointerFade`, and refuses a value of another id. |
| `theme` | `theme.pnyx`, `<name>.pnyx` | you, or `pnyx theme new` | The [theme schema](theme-schema.md), without the header. |
| `template` | `template.pnyx` in a template folder | you, or `pnyx template save` | `name`, `title`, `description?`, `version?`, `deck`, `theme?`, `variables`, see [templates](format.md#templates). |
| `layout` | `layouts/<name>/layout.pnyx` | you, or `pnyx layout new` | `name`, `title?`, `description?`, `fields`, `anim?`, see [write a layout](../how-to/write-a-layout.md). |
| `presenter-layout` | `presenter-layouts/<name>.pnyx` in the per-user config folder or next to `deck.md` | `pnyx dev`, from the Layout window of the speaker page | `name` (1 to 40 characters), `id?`, `tree`, `dock?` (`bottom`, `top`, `left`, `right`), `tags?`, `modified?`. `tree` is `{ "v": 1, "root": node }`, a node being `{ "area": [panel, ...], "tabs"?: true }` or `{ "dir": "row" \| "column", "parts": [{ "ratio", "node" }, ...] }` with 2 to 4 parts whose ratios add up to 100, at most 4 splits deep. Panels are `current`, `next`, `notes`, `slides`, `tools`, `timer`, each placed once, and one of the first three is placed. See [save presenter layouts as files](../how-to/save-presenter-layouts.md). |

`pnyx apply` reads a `.pnyx` batch or a plain `.json` batch.

## Theme files

A theme is a YAML file. This one is complete and valid. Save it as `midnight.pnyx` (or `themes/midnight/theme.pnyx`) and run `pnyx theme apply midnight`:

```yaml
# A dark theme with a green accent.
pnyx: theme
v: 1
name: midnight
label: Midnight
mode: dark
aspect: fill
colors:
  bg: "#101820"
  bgAlt: "#16222e"
  surface: "#1d2b3a"
  ink: "#f2f5f7"
  muted: "#b4c0cb"
  dim: "#8795a3"
  accent: "#3ddc97"
  accentAlt: "#6ec6ff"
  good: "#3ddc97"
  bad: "#ff6b6b"
  line: "#2c3e50"
fonts:
  body: { family: Inter, fallback: sans-serif, cyrillicFallback: Manrope }
  heading: { family: Inter, fallback: sans-serif, cyrillicFallback: Manrope }
  mono: { family: JetBrains Mono, fallback: monospace, cyrillicFallback: JetBrains Mono }
scale: { title: 1, body: 1 }
radius: { card: 8px }
```

Colours that start with `#` need quotes, because `#` starts a comment in YAML. Everything else may stay bare. `pnyx theme show midnight` checks the contrast of the colours. A test of this repository extracts this snippet and validates it, so it stays true.

## Which name does a theme path take?

A theme argument or a `theme:` line names a file. `pnyx` looks for it in this order: the file as written, then `<name>.pnyx`, then the folder `<name>/theme.pnyx`. The deck stores the path of the file it found. A theme file with a pack folder beside it (`layouts/`, `components/`, `icons/`, `assets/`, `fonts/`) is a [theme pack](../how-to/restyle-a-deck.md).

## Edit by hand

The files are meant to be readable. Keep the header, keep the version, and run `pnyx validate` or `pnyx migrate --check` afterwards: `pnyx doctor` lists every `.pnyx` file that is older or newer than this pnyx reads.

## Editors

Associate the extension with YAML so that the editor colours and folds it. YAML highlights JSON as well. In VS Code:

```json
{ "files.associations": { "*.pnyx": "yaml" } }
```

The JSON Schema of each kind ships in the package (`@pnyx/cli/schemas/marks`, `session`, `batch`, `settings`, `theme`, `template`, `layout`, `presenter-layout`) and `pnyx schema theme` prints it. With the YAML extension of Red Hat installed, `yaml.schemas` maps a schema to files:

```json
{
  "yaml.schemas": {
    "./node_modules/@pnyx/cli/schemas/theme.schema.json": ["theme.pnyx", "themes/*.pnyx"],
    "./node_modules/@pnyx/cli/schemas/template.schema.json": "template.pnyx",
    "./node_modules/@pnyx/cli/schemas/layout.schema.json": "layout.pnyx",
    "./node_modules/@pnyx/cli/schemas/marks.schema.json": "*.marks.pnyx"
  }
}
```

## Git

`pnyx new` writes a `.gitignore` that lists, among other entries, `.pnyx/` (the session) and `*.marks.pnyx`. Remove the second line when the team shares marks.
