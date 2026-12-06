# Why pnyx

This page explains the problem pnyx solves, the design that follows from it, and what it does not try to do.

## What is the problem?

Agents can write the text of a presentation well. They write the layout badly when the format is free-form: text overflows a slide, speaker notes drift from the slide they belong to, and a theme change breaks a page nobody looked at. People then fix the deck by hand, which defeats the point.

Existing tools are built for people who write slides in an editor, or for developers who want components and code in their slides. Neither is built for an agent that produces a deck and a human who reviews and presents it.

## What does pnyx do about it?

- **One small, checked format.** A deck is one `deck.md` file. Each slide is a typed block with fields, followed by its speaker notes. The type decides the layout, so the agent chooses content and not CSS.
- **One schema.** A Zod schema validates the file and the JSON that the MCP server receives. Hard limits on text length, items per card and slide count mean a valid slide fits its layout. Errors name the slide, the field and a fix.
- **A lint loop for agents.** The lint step opens the rendered deck in headless Chromium and measures overflow, boxes outside the frame, small fonts, missing alt text and notes, and the sum of slide timings against the planned duration. It also produces a PNG per slide and a contact sheet, so the agent sees what a person will see.
- **Safe by construction.** A deck is data, and by default it runs no author code. All text is escaped, Markdown has raw HTML disabled, links and images are restricted, and themes are validated tokens. See [safe rendering](../adr/0009-safe-rendering.md).
- **Themes and templates as data.** A theme is a validated token file that compiles to CSS variables. A template is a folder with a theme, a starting deck and variables, so a brand look can be committed and reused.
- **A presenter view without a server.** The output is a static folder, or a single HTML file. The notes page syncs with the deck through `BroadcastChannel`. An optional `pnyx serve` adds a token-protected connection for a second machine or a phone used as a clicker.
- **One core, three doors.** The CLI, the MCP server and the agent skill all call the same TypeScript core, so they cannot disagree about what a valid deck is.

## What does pnyx not do?

- It is not a slide editor and has no visual authoring UI.
- It does not run author code by default. Decks are `strict`: typed slides, no HTML, no scripts. An author can opt in to sanitized HTML, layouts and CSS (`extended`) or local scripts (`custom`), see [trust levels](../how-to/trust-levels.md). For live components that need the network, use a tool built for that.
- It does not produce PowerPoint files. Export covers PDF, PNG and single-file HTML. An image-based PowerPoint export is not available.
- It starts from a fixed set of slide types. That is the trade for decks that cannot overflow. Layout templates, theme packs and animation presets widen it without code.

## Where do I read more?

The [architecture](architecture.md) shows how the parts fit together. The [glossary](../glossary.md) defines the terms.

Each major choice has an [architecture decision record](../README.md#decisions).
