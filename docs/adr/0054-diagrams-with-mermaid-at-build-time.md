# 0054: Diagrams with Mermaid at build time

Status: Accepted

## Context

Flowcharts, sequences, state and ER diagrams are the diagrams that talk slides need. Mermaid is the common text format for them and agents write it well. Mermaid measures text in a DOM, so it cannot run without a browser. The options were Playwright with the `mermaid` package, `@mermaid-js/mermaid-cli` (the same, in a wrapper with its own Puppeteer) and the `rehype-mermaid` approach (also Playwright). Mermaid's own SVG contains a `<style>` element, may contain `foreignObject` for HTML labels, and uses ids that are random unless asked otherwise.

Checked on 2026-12-02: the current release is 12.4.1 (one day old), the newest release older than the seven day policy is 12.3.0 (2026-11-03). It ships `dist/mermaid.min.js`, a script that defines `window.mermaid`, and exposes `initialize`, `parse` and `render`. `securityLevel: 'strict'` is the default. `htmlLabels: false` gives `<text>` instead of `foreignObject`. `deterministicIds` and `deterministicIDSeed` make ids stable.

## Decision

- A `diagram` slide has `source`, `title` and `caption`. The source is checked in core without Mermaid: the first token must be one of eleven kinds, a `%%{` directive, front matter, `click`, `link`, `callback`, `style`, `classDef`, `:::`, HTML tags and URLs are refused, and size is limited to 1500 characters, 60 lines and an estimate of 40 nodes. Themes, styles and security are set by the deck, never by the source.
- Render stays pure. It exports `diagramRequests(deck, theme, options)`, which lists what must be drawn (source, theme tokens, size, fonts) and `diagramKey`, and `renderDeck` takes `diagrams`, a synchronous lookup `DiagramPort`. A precomputed `diagrams/<slide id>.svg` in the assets map works too. Without a picture the slide shows a placeholder and the warning `E_RENDER_DIAGRAM_NO_RENDERER`.
- The CLI draws before it renders. `createDiagramRenderer` loads `mermaid` from the project (or from where the CLI is installed, which is where a peer lives) by file URL into a blank page of the existing optional Playwright adapter. The theme tokens become Mermaid `themeVariables` of the `base` theme, with larger sizes for the 1920 px stage. The fonts of the theme are injected as base64 faces, so text is measured with the real glyphs.
- In the page, every computed paint and text property is written into the elements as presentation attributes, then `<style>` and `style` attributes are removed. The SVG then needs no stylesheet and the strict sanitizer can accept it. The sanitizer for diagrams is `sanitizeSvg` in core. It reuses the HTML sanitizer with a larger input and depth limit, a few more SVG elements (`marker`, `title`, `desc`) and attributes, and drops script, style, `foreignObject`, event handlers and external references. Render sanitizes again before it embeds the SVG.
- Ids are prefixed per slide (`s-<slide id>--dg...`), so markers of two diagrams never clash, and the page ids stay inside the reserved scheme.
- Results are cached in `.pnyx/cache/diagrams/<sha256>.svg`. The key covers the source, the theme tokens, the size, the font families and the Mermaid version.
- `mermaid` is an optional peer dependency of `@pnyx/cli`, pinned to a version that is older than seven days. The CLI also lists it as a dev dependency for tests. Core and render have no new dependency.
- A built deck needs neither Playwright nor Mermaid.

## Consequences

- Diagrams with a wide natural size are scaled down and their text shrinks. Lint reports text under 22 px, which is the pressure to split diagrams.
- Without Playwright and Mermaid a deck with diagrams cannot be built. The error names the install command.
- A new Mermaid release can change a picture, so the cache key contains its version and the peer is pinned.

## Update, 2026-12-06: declared by `@pnyx/app`

The peer is declared and loaded by `@pnyx/app` now, which the CLI and the MCP server share, see [ADR 0057](0057-application-layer-package.md).
