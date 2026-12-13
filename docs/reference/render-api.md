# Render API reference

`@pnyx/render` turns a validated deck and a theme into the files of a static presentation: a deck page, a speaker notes page, stylesheets, scripts and fonts. It is pure. It reads no files, touches no DOM and has no clock, so the same input gives the same bytes. The CLI writes the files and copies the images.

## Functions

| Export | Purpose |
| --- | --- |
| `renderDeck(input)` | Returns `Result<RenderOutput, Issue[]>`. |
| `resolveTheme(themeOrName, overrides?, assets?)` | Validates a theme or a built-in name, applies overrides, attaches fonts. Returns `Result<ResolvedTheme, Issue[]>`. |
| `compileThemeCss(theme, { fonts? })` | The `--pnx-*` custom properties and `@font-face` rules. `fonts: 'inline'` (default) writes data URIs, `'files'` links `<file>.woff2` next to the stylesheet. |
| `BUILTIN_THEMES` | The six built-in themes as data, see the [themes reference](themes.md). |
| `checkContrast(colors)` | WCAG ratios for the required colour pairs. |
| `createLayoutRegistry(layers)` | Merges layouts, see [layouts](#layouts). |
| `createIconRegistry(...packs)` | An icon registry with the built-in icons and optional packs. |
| `qrSvg(text, label)` | A QR code as inline SVG, or `undefined` when the text is longer than 271 bytes. |
| `@pnyx/render/shiki` | `createShikiHighlight(languages?)` builds the highlight port. |

## Render input

| Field | Type | Meaning |
| --- | --- | --- |
| `deck` | `Deck` | A deck from core. |
| `theme` | `ResolvedTheme` | From `resolveTheme`. |
| `options` | `RenderOptions` | See below. |
| `assets` | `Record<string, Uint8Array>` | Images and the logo by deck-relative path. |
| `highlight` | `HighlightPort` | Optional. Without it, code is plain text. |
| `layouts` | `LayoutRegistry` | Optional project layouts, applied before the built-in ones. |
| `icons` | `IconRegistry` | Optional. |

### Options

| Option | Default | Effect |
| --- | --- | --- |
| `singleFile` | `false` | One self-contained `index.html` and `notes.html` with CSS, scripts, fonts and images inline. |
| `print` | `false` | Marks the page for static print: all slides stacked, no animation (`class="pnx-print pnx-static"`). |
| `assetBase` | `assets/` | URL prefix of the stylesheet and scripts in the pages. |
| `liveReload` | `false` | Allows `connect-src 'self'` so the dev server can push reloads. |
| `aspect` | the deck, then the theme (`fill`) | `fill`, `16:9`, `16:10` or `4:3`, see the [stage reference](stage.md). |
| `typeScale` | the deck, then the theme | Text and layout size on a `fill` stage, 0.75 to 1.333. |
| `size` | `{ w: 2560, h: 1440 }` | The window size a `fill` deck exports and prints at. The stage becomes the canvas of that window. A fixed shape ignores it. |
| `scheme` | `primary` | `alt` selects the `colorsAlt` colours of the theme. |
| `watermark` | `true` | `false` leaves the pnyx mark out. No key or licence is needed. |
| `network` | none | `{ accept }`: the hosts the owner accepts a deck to load content from, as the presets `youtube` and `vimeo` or exact origins. An invalid entry is the error `E_TRUST_NET_HOST_INVALID`. The deck page policy gets `frame-src` with the accepted hosts that a slide uses, the referrer meta tag and nothing else. The output has `network: { accepted, unused, blocked }`. Without an accepted host a video slide is a poster with a link and a demo in `embed` mode is the window button. The CLI flag, the environment variable and the config key are in the [CLI reference](cli.md#config-file), the rules in [format](format.md#network). |

## The pnyx mark

Every slide section ends with a `div.pnx-watermark[data-pnx-watermark]`: the logo mark and the wordmark under it, in the bottom right corner, no link, with `title` and `aria-label` "Made with pnyx" in the deck language. It is in `index.html`, `notes.html`, print, PNG and PDF. Its critical styles are inline and `!important`. Author CSS that names it is refused with `E_TRUST_CSS_REJECTED`, so the layout stays as designed. The page data holds `watermark` (true or false) and `generator` (`name`, `version`). The page has `<meta name="generator">`. See [licensing](../explanation/licensing.md#what-to-expect-from-the-pnyx-mark) and [support pnyx](../how-to/support-pnyx.md).

## Output

`RenderOutput` has `files`, `entry` (`index.html`), `notes` (`notes.html`) and `warnings`. Each file has `path`, `content` (text or bytes) and `contentType`.

| File | Content |
| --- | --- |
| `index.html` | The deck page. |
| `notes.html` | The speaker page with a `template` that holds every slide and its interface CSS inline. |
| `assets/deck.css` | Theme, layouts, signature, print rules and the runtime chrome CSS. |
| `assets/deck.js`, `assets/notes.js` | The runtime scripts. |
| `assets/*.woff2` | The fonts of the theme. |

Single-file mode writes only the two pages. Images are not part of the output in multi-file mode: pages refer to the deck-relative path, and the CLI copies the files. In single-file mode they become data URIs.

Both pages contain `<script type="application/json" id="pnx-data">` with `v` (the page data version), `deckId`, `title`, `lang`, `aspect` (stage size `w` and `h`, plus `fill` with the base canvas `w`, `h` and the shape range `min`, `max` for a `fill` stage), `durationSec`, `theme` (`name`, `scheme`), `slides`, `ui` (the interface strings in the deck language), `trust`, `watermark`, `network` and `generator`. A slide has `id`, `index`, `type`, `title` (plain), `timingSec`, `notesHtml` (safe HTML), `notesText`, `spokenWords` (the words of the notes without the cue lines), and where they apply `steps` (build steps), `pointer`, `marks`, and for a demo slide `demo` (`window` or `embed`) and `demoUrl`. The deck id is the first 12 hex digits of the SHA-256 of the title and the slide ids. Slides without a timing share the rest of the planned duration, or use `timing.defaultSeconds`. The page ids `pnx-data`, `pnx-slides` and `pnx-notes-root` are reserved, and slide ids always start with `s-`.

## Issues

Failures come back as issues with stable codes, see [error codes](error-codes.md#render-issues). Missing or invalid images, an unknown slide type and an invalid theme stop the render. Everything else is a warning in `warnings`: low contrast in a custom theme, a font file that was not provided, Cyrillic text in a font without Cyrillic, unused assets, small images and QR addresses that are too long.

## Safety

- All text goes through one `esc()` function. Markup is built with a tagged template that accepts only already-safe values.
- Inline markup comes from core's syntax tree and only produces strong, em, code, links and line breaks. Links must be https, mailto or relative.
- Images come only from the assets map, are recognised by their first bytes and need alt text.
- Theme values are validated by core and checked again before they reach CSS. No raw string reaches a style element.
- JSON in the data element escapes `<`, `>`, `&` and the two line separator characters.
- The reasons for the Content-Security-Policy are in [design decisions](../explanation/design-decisions.md#rendering-and-safety).

## Extensions

`RenderInput.project` holds the files of the deck folder and `RenderInput.pack` a theme pack, both as plain data (the CLI reads the files, render never does):

| Part | Where it comes from | Trust level needed |
| --- | --- | --- |
| `layouts` | `layouts/<name>/layout.html`, `layout.css`, `layout.pnyx` | `extended` |
| `components` | `components/<name>.html` | `extended` |
| `css` | `custom.css`, or the stylesheet of a pack | `extended` |
| `icons` | `icons/<name>.svg`, sanitized | any |
| `animations` | extra keyframes | any |
| `scripts` | `custom.js` and similar | `custom` |

Files above the level of the deck are ignored with `E_TRUST_FILE_IGNORED`. The order of layouts is project, then theme pack, then built-in. Components and icons of the project win over those of the pack.

`applyTheme(deck, pack, base?)` returns a render input that holds the same deck value with the theme and the files of the pack, so a deck can be restyled without touching its content. `createTemplateLayout`, `iconPackFromSvg`, `assembleExtensions`, `frameSourcesOf` (the `frame-src` origins of a built page), `KNOWN_PRESETS` and `LUCIDE_PACK` are exported for the CLI and for tests.

The `trust` object of the page data holds `level`, `cssBytes`, `cssRules`, `layouts` and `scripts`.

At the level `custom` each script is wrapped in a strict-mode function, written inline after the deck runtime and listed by hash in the CSP. The CSP stays `default-src 'none'` with `connect-src 'none'`. A deck that uses a background video or a video file on a slide also gets `media-src data: 'self'`. A deck with an accepted host also gets `frame-src` with those origins, on the deck page only.

## Layouts

Every slide type is a layout object with `type`, `fields`, `css` and `render(slide, ctx)`. The registry resolves a type in this order: project, then theme, then built-in. A project layout can replace a built-in one or add a new name. Layout CSS is scoped to `.pnx-<type>`. A layout gets a context with the language, the icon registry, the highlight port, an image resolver, a QR function and the render messages, and nothing else.

## Motion

Elements opt in with `data-anim="<preset>"`. The runtime starts the animation and reads `data-delay`, `data-duration` and `data-stagger`. The presets of the runtime stylesheet are `fade-in`, `fade-up`, `slide-left`, `zoom` and `blur-in`. Render adds `slide-right`, `slide-up`, `pop`, `marquee`, `parallax-tilt`, `spotlight`, `draw-svg` (keyframes and rules, emitted only when a slide uses them), and the runtime drives `typewriter`, `count-up` and `stagger`. A name that nothing defines gives `E_RENDER_ANIM_UNKNOWN`: a built-in preset, a `pnx-a-<name>` rule of a theme, and a rule on `[data-anim="<name>"]` or `@keyframes <name>` in a layout or `custom.css` all count as a definition. `count-up` also reads `data-from` (the start value) and `data-ease` (`linear`, `ease-in`, `ease-out`, `ease-in-out`). The default duration of the theme only fills elements without a `data-duration` of their own. A theme adds presets with `animationCss`, which accepts only checked names and keyframes. Only opacity, transform and filter animate. Reduced motion shortens every animation, and `?static` turns animation off. The slide transition length is the custom property `--pnx-transition-duration`.

## Print

The stylesheet sets `@page` to the stage size, one slide per page, `print-color-adjust: exact` and no animation. The notes page is separate, so notes are never printed with the deck. Each build step as its own page is a task of the CLI export, because steps are a runtime state.

## Icons

`createIconRegistry` ships a few small icons (check, x, arrow-right, dot, star, bolt, shield, file) and a subset of 114 Lucide icons (ISC) as inline SVG with `currentColor`, 117 names in all. The small set wins over Lucide for the same name. A card icon is looked up by name in the registry and otherwise shown as a short glyph such as an emoji. Packs are plain objects from name to SVG markup.
