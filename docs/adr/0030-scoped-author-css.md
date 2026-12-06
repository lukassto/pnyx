# 0030: Scoped author CSS with an own block parser

Status: Accepted

## Context

`extended` decks may ship `custom.css`, layouts ship `layout.css`, and theme packs ship stylesheets. This CSS must not reach outside the deck stage, load anything or break the page. Marpit prefixes every selector with a scope attribute (`style scoped`) and the native `@scope` rule has uneven support. Scoped `@keyframes` are not implemented by browsers, so names must be renamed by the tool. PostCSS in `render` would add a runtime dependency and a second code path, and `core` cannot use it.

## Decision

- A tiny block parser (`packages/core/src/css`) handles comments, quotes, parentheses and nested braces. It supports style rules, `@media` and `@keyframes`. Everything else, including `@import`, `@font-face`, `@namespace` and `@property`, is rejected.
- Every selector is prefixed with the scope: `.pnx-stage` for deck and theme CSS, `.pnx-slide[data-layout="name"]` for a layout. `:scope` stands for the scope element itself. Selectors on `html`, `body`, `head`, `:root` and `:host` are rejected.
- Keyframes are renamed with a per-scope prefix and the `animation` and `animation-name` values that use them follow.
- Declarations: no `expression()`, `javascript:`, backslash escapes, `image-set()`, `attr()`, `position: fixed`, and `url()` only for `#fragment` and base64 raster data URIs.
- Size caps (bytes, rules) are checked first, and the sizes are recorded in the `pnx-data` JSON under `trust`.
- A failing rule is dropped and reported as `E_TRUST_CSS_REJECTED`. The rest of the file still applies.

## Consequences

- The scoper is small and has a property test: for arbitrary input no output selector leaves the scope and no import or external `url()` survives.
- Only the features above work. Nested CSS (`&`), `@container` and `@layer` can be added with a test each.
