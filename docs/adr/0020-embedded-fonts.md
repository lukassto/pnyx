# 0020: Embedded subset fonts

Status: Accepted

## Context

Decks must look the same on every machine, work offline and from `file://`, and must not call a font CDN. Variable fonts with Latin and Cyrillic are large when embedded whole.

## Decision

Nine open fonts under the SIL Open Font License 1.1 are embedded: Geist, Geist Mono, Inter, JetBrains Mono, Source Serif 4, Source Sans 3, Source Code Pro, Space Grotesk and Manrope. `packages/render/scripts/build-fonts.py` builds them with fontTools in a throwaway virtual environment (run with `python -I`, no Homebrew). It pins the optical size axis, cuts the weight axis to 400 to 700 or 800, subsets to Latin, Latin Extended-A, punctuation, arrows and Cyrillic, and writes woff2 files and the license texts under `packages/render/fonts`. `scripts/embed-fonts.mjs` turns them into base64 TypeScript modules, so `@pnyx/render` needs no file system. Italics are not embedded: emphasis is colour, not slant.

A theme embeds the fonts its roles use. When a font has no Cyrillic glyphs (Space Grotesk), the Cyrillic fallback named in the theme is embedded too, and the warning `E_RENDER_CYRILLIC_FONT` tells the author when Cyrillic text meets such a font. Multi-file output writes the fonts as `assets/*.woff2`, single-file output writes data URIs. Sizes are in the [themes reference](../reference/themes.md#fonts).

## Consequences

- The package grows by about 430 KB of base64 modules. Output only contains the fonts a theme uses (21 to 110 KB per theme).
- The OFL requires the license text with each font. It is shipped in `fonts/licenses` and listed in `THIRD_PARTY_NOTICES.md`.
- Adding a font means one entry in the script, a rebuild and a manifest update.
