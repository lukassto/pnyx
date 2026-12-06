# 0055: Inline icons, image frames, code steps and slide language

Status: Accepted

## Decision

- **Inline icons.** `:icon{lucide:rocket}` and `:icon{rocket}` are a new inline node `icon` in the core text AST. Core validates only the syntax (lowercase name, optional pack, 40 characters); malformed text stays literal and is reported as `E_SCHEMA_ICON_INVALID`. The registry lives in render, so existence is checked there, and an unknown name is `E_RENDER_ICON_UNKNOWN` with up to three similar names. The renderer draws the registry SVG inside `span.pnx-inline-icon`, sized `1em`, `currentColor`-based, and never writes the name into the page. Icon packs of the project reach inline text through a scope that `renderSlides` opens around each layout call. The call is synchronous, so a module variable is safe, and it is restored in a `finally`. Chosen over `:rocket:` because emoji shortcodes suggest emoji, which lint flags.
- **Image frames.** `frame` (`none`, `browser`, `device`, `shadow`, `round`) and `effect` (`none`, `duotone`) on image slides and on single images. CSS only. The duotone is a grayscale picture multiplied onto the accent colour with a `lighten` layer in a dark accent, so it follows the theme without a second image.
- **Code steps.** `highlight` accepts a step spec `1-3|5|7-9` next to the line list. The layout puts one marker element per later step into the panel with `data-build`, so the existing runtime machinery counts the steps and toggles `is-built`. CSS reads the markers with `:has()`, with rules of equal weight in step order, so the latest built step wins. No runtime change was needed. Print shows all lines and marks each highlighted one.
- **Slide language.** `lang` on any slide, a BCP 47 tag, becomes the `lang` attribute of the slide section when it differs from the deck.

## Consequences

- Browsers without `:has()` show the first group only. All supported browsers have it.
- The body-size rule of lint no longer applies to code, which is monospace at 25.8 px by design. The minimum of 22 px still does.
