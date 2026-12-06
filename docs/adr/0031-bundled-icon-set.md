# 0031: Lucide subset and local SVG icon packs

Status: Accepted

## Context

Slides need icons that follow the text colour and cost nothing at runtime. Candidates: Lucide (ISC), Tabler (MIT), Phosphor (MIT) and Simple Icons (CC0, brand marks with trademark limits). Lucide is one stroke style on a 24 pixel grid and its licence allows copying with the notice.

## Decision

- Bundle a subset of Lucide: `packages/render/scripts/embed-icons.mjs` reads `icon-names.txt`, fetches those icons from a pinned `lucide-static` release and writes `src/icons/data/lucide.ts`. The 114 icons add about 20 KB of source to `render` and only the icons that a deck uses reach its HTML.
- The notice goes into `THIRD_PARTY_NOTICES.md`. The earlier built-in icons keep priority, so existing slides do not change.
- Authors add packs as `icons/<name>.svg`. Each file passes the HTML sanitizer, must be one `<svg>` and gets the `pnx-ico` class. Pack icons override the bundle.
- Brand marks are not bundled. An author can add them as local SVG files and owns the trademark question.

## Consequences

- `{{icon "rocket"}}` and the `icon` field of cards work with any of the bundled names.
- Updating Lucide means editing the version and the name list, then running the script.
