# 0050: Size budgets come from measured sizes

Status: Accepted

Related: Revises the budget figures named in [0044](0044-server-transport-and-budgets.md) and [0020](0020-embedded-fonts.md).

## Context

The first budgets for `core` (60 KB) and `render` (420 KB) were set before the packages existed and never measured. `size-limit` counts "with all dependencies, minified and gzipped", so the figures include what the bundle pulls in.

## Decision

Budgets are the measured size plus about 10 percent, so that a real regression fails and ordinary growth does not.

| Bundle (gzip) | Measured on 2026-12-02 | Old limit | New limit |
| --- | --- | --- | --- |
| `core` | 75.9 KB | 60 KB | 84 KB |
| `render` with embedded fonts | 480.8 KB | 420 KB | 530 KB |

The other budgets were measured at the same time and keep their limits: deck page 18.3 of 20 KB, notes page 28.9 of 40 KB, editing bundle 4.0 of 6 KB, server transport 1.9 of 2 KB, `lint` 14.8 of 30 KB, `cli` 48.0 of 80 KB, `mcp` 11.2 of 20 KB.

Reasons for the two new figures:

- `core` carries `zod` and `yaml`, which are bundled into `dist/index.js`. They make up most of the size.
- `render` embeds nine font families as base64 woff2 subsets (about 450 KB of source, already compressed) and the icon subset (about 20 KB). The fonts are what the themes need, so they are not trimmed. The icon subset holds only the names in `packages/render/scripts/icon-names.txt`.

## Amendment of the core budget to 102 KB

`core` measures 92.7 KB (gzip, with `zod` and `yaml` bundled), so its budget goes from 84 KB to 102 KB, about 10 percent above the measurement. The growth comes from the schemas and code that arrived since the first measurement: the chart, diagram, icon and frame schemas, the SVG sanitizer for diagrams, and the `.pnyx` design files (theme, template and layout kinds, the YAML body reader and the header edit). No other budget was lowered.

## Consequences

- A change that grows `core` or `render` by more than about 10 percent has to say so in an ADR.
- The CLI loads `render` from the package, so the page budgets above are the ones a visitor feels. `render` runs at build time and is not shipped to browsers.
