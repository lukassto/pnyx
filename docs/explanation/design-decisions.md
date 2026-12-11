# Design decisions

The choices that shape pnyx and the reason for each, grouped by topic. [Architecture](architecture.md) shows how the parts fit together, and the [reference](../README.md#reference) lists the exact behaviour.

## Format and schema

A deck is one `deck.md` file: YAML frontmatter, slides separated by `---`, and a typed `::: type` block per slide with YAML fields. Agents can write it reliably and a person can review it in a diff. Pure YAML has the "Norway problem" (`no` becomes a boolean), and MDX or a TypeScript config would execute code when loaded. Speaker notes follow a `Notes:` line as light Markdown.

A Zod schema in `packages/core` is the single source of truth. The parser, the MCP tool inputs and the JSON Schemas for editors all derive from it, so they cannot drift. Hard limits on text length, items per card and slide count live in the schema, so a layout cannot overflow.

Every file type carries its own format version, independent of the package version: `schemaVersion` in `deck.md`, `version` in `pnyx.config.yaml`, `v` in the header of the `.pnyx` files. A migration is a chain of small pure steps, one per version, each with fixtures. Every command reads an older file through the chain in memory, and `pnyx migrate` is the only command that writes the upgrade. A file newer than the tool is refused with a message that names both versions. See [versions](../reference/versions.md).

## Errors and the generated reference

Functions that can fail in expected ways return `{ ok: true, value }` or `{ ok: false, error }`. Exceptions are for bugs. Every error has a stable code with a family prefix (`E_PARSE_*`, `E_SCHEMA_*`, `E_LINT_*`, `E_FS_*` and others), a slide number, a field path and a fix hint, identical in CLI output, `--json` and MCP errors, so an agent can react without parsing sentences.

The error codes page, the CLI help, the MCP tool tables, the lint rules page and the doctor checks are generated from the catalogs in the code. `pnpm docs:drift` fails when a page differs from its source. The CLI itself is a table of commands read by the dispatcher, by `--help` and by the generator, parsed with `node:util` `parseArgs` in strict mode, so there is no parser dependency and unknown options are errors.

## Rendering and safety

Rendering is done by typed string renderers. All text is escaped, Markdown is a subset with raw HTML disabled, links are https, mailto or relative, and images stay inside the deck folder. Themes are validated tokens, so no raw string reaches a `<style>` element. See [the threat model](threat-model.md).

Every page carries a Content-Security-Policy meta tag with `default-src 'none'`, and a built page has `connect-src 'none'`, because a deck must work from `file://` and from any static host and must not reach a network. `pnyx dev` and `pnyx serve` widen the policy of the pages they serve, see [the dev server](../reference/dev-server.md). A single-file page lists the SHA-256 of its one inline script. A multi-file page uses `script-src 'self'`, because subresource integrity does not work from `file://`. There is no `'unsafe-eval'` anywhere. `style-src` allows `'unsafe-inline'`, which is harmless here because images and fonts are limited to the page itself and data URIs.

Author HTML (trust level `extended`) goes through an own allowlist sanitizer in `core`. An allowlist survives new browser features and a denylist does not, and `core` has no DOM, so DOMPurify does not fit. Author CSS goes through a small block parser that prefixes every selector with the slide scope and drops what is not allowed, such as `@import`, `url()` to the network or `position: fixed`. The class prefixes `pnx-` and `s-` are reserved. Layout templates use a Mustache-like language with no expressions, filters or helpers and hard limits on size and depth, so every template ends. See [trust levels](../how-to/trust-levels.md).

## Importing a theme from a page

`pnyx theme import` reads an HTML deck as text and never runs it. A browser would give exact computed styles, but loading a page means running its scripts and requests, and the page is input from outside the project. So the import tokenizes the CSS itself with a small tolerant reader (a few hundred lines, no dependency), counts scripts, handlers, frames, `@import` and remote addresses without using them, and reads values that are written in the CSS. What a static read cannot know, such as styles built by a script, ends in a clear error instead of a guess.

Every value goes through the same path as a hand-written theme. Colours are read by the colour code that the contrast check already uses and are written as hex or `rgb()` from numbers. Fonts are mapped to the nine bundled families, because a theme names a family and a bundled file, never a font of the page. A gradient becomes an SVG that the importer writes from numbers and a fixed template, so no text of the page reaches the file. A copied logo or picture must stay inside the folder of the page, is checked by its first bytes, and an SVG must be free of scripts, styles and links. Hostile CSS can therefore at worst give a value that is left out, and the report says which. Screenshots are not read: guessing a theme from pixels needs an image decoder, and a wrong guess looks like a right one.

## Network access for video and demos

A deck builds and opens with no network at all. A `video` slide from YouTube or Vimeo and a `demo` slide in an embedded frame need the owner to name the host: `--accept-network`, `PNYX_ACCEPT_NETWORK` or `network.accept` in `pnyx.config.yaml`. It is not a field of `deck.md`, because a deck can come from a stranger. For the same reason a project config file may accept only the presets `youtube` and `vimeo`, and a deck at the trust level `custom` never gets a frame. Ids are never free text: a pasted link is reduced to a checked id, and the player address is built from that id. A host that is not accepted is a warning, and the slide shows a poster card with a plain link. The page policy gets a `frame-src` rule for the accepted origins. See [embed video and demos](../how-to/embed-video-and-demos.md).

## Free mode

A deck is data that may come from a stranger, so its own `trust` field alone does not give a received deck more rights than the owner wants. Free mode is the owner's setting: `--trust`, `PNYX_TRUST` or `trust.default` in `pnyx.config.yaml`. It is the default and the ceiling of every deck, so an owner who wants creative decks grants the level once instead of per deck. It follows the shape of the network opt-in: the flag beats the environment, which beats the project file, a project file may not grant `custom` because it can travel with a deck, the build notice names the source, and an agent session may not pass the flag. Above `strict` the findings about fit, density and word counts are warnings, because a free design is judged by looking at it, while safety, contrast and character limits keep their weight. See [trust levels](../how-to/trust-levels.md#how-do-i-turn-on-free-mode).

## The scene and motion

A diagram that moves is built from a few primitives: positioned shapes, routed edges, a point that travels along a path, a step counter and text effects. The `scene` slide gives these as data, so it works at `strict`, and agents compose them instead of writing markup or scripts. All geometry is computed at build time by pure functions, so a build is deterministic and diffable. All motion is compiled to CSS: a packet is an SVG dot with `offset-path` and keyframes whose stops include the waits, and a node lights through keyframes whose windows come from the same lengths. Compiled motion can be exported at any step, paused with `animation-play-state`, and switched off under reduced motion without code. The only script is the timer of `drive: auto`, shared with the `steps` flows. Selectors and keyframe names use a hash of the scene and numeric indexes, never an id of the deck, and the rules go into the deck stylesheet, so no text of the deck reaches a style element. Geometry problems are warnings, because a free design may want a node at the edge.

The runtime publishes the position of the talk as attributes and custom properties (step, step count, progress, direction, slide index, deck progress, pause), so a layout at `extended` can follow the talk with CSS alone. The motion pause is one state for the audience: the pause key and a paused talk timer both hold it. It travels as its own register, which older pages drop as an unknown kind.

Slide transitions are a closed list of named kinds (`wipe`, `iris`, `diag`, `scan`, `flip`, `glitch`, `morph` and the older ones). Each is a pair of fixed keyframes for the view transition of the browser, and going back plays the pair reversed with the leaving slide on top, so a deck names a kind and never ships code. Where the browser has no view transitions the slides cross-fade, and reduced motion turns every kind into a short cross-fade. `morph` pairs elements through a checked id that the runtime turns into a `view-transition-name` on one slide at a time, because the name must be unique in the page.

The size budgets grew with these features and stay measured sizes plus a small margin: the deck runtime to 25.2 KB and the chrome stylesheet to 11.4 KB (gzip), core to 108 KB, the renderer to 570 KB and the app services to 70 KB (gzip), and the starter page, which holds every slide type, to 440 KB as one file with a 117 KB stylesheet. The scene stylesheet is only added to a deck that has a scene.

The `steps` ring keeps its own geometry table. Moving it onto the scene engine would change its markup and its tests for no gain in what it can do.

## Runtime, sync and presenting

`@pnyx/runtime` is vanilla TypeScript with no runtime dependencies, built into two self-contained scripts that the renderer inlines as strings and hashes for the policy. The runtime never uses `eval`, `fetch` or a string timer. Pure logic has no DOM, and the glue takes a window, a clock and storage through one `Env` object. Size budgets come from measured sizes plus about 10 percent, so a real regression fails and ordinary growth does not.

The deck page and the speaker page sync through `BroadcastChannel` and `localStorage` events at once, because which of them reaches the other page on `file://` depends on the engine. Messages carry a sender id and a counter, so duplicates cost nothing. State is a set of conflict-free registers and sets merged with a Lamport clock, and a heartbeat with a state digest heals lost messages. A server adds a third transport behind the same interface. See [the sync protocol](../reference/sync-protocol.md).

`pnyx dev` and `pnyx serve` run four checks on every request: loopback bind, an exact `Host` header (a 421 stops DNS rebinding), an `Origin` header that must be the server itself, and a random token for the sync endpoints. The token travels in the URL fragment, which browsers never send. The page itself stays static: a separate script that only the servers add hands the transport to the page, so a built file carries no network code. The speaker page is served to loopback clients only, even with `--lan`. See [the dev server](../reference/dev-server.md).

The presenter settings are two tables with one row shape: what the audience sees travels with the speaker's look, and what stays on the presenter's machine does not. A new setting is a row, and the settings panel, validation, import and export and the [reference page](../reference/presenter-settings.md) all follow from it. The pointer is mirrored on the deck page, a mark is a pin or a box without an element picker, and a mark in progress is mirrored as a draft. The deck controls stay hidden until the pointer enters a corner zone, so a deck on a projector shows only the slide.

The arrangement of the speaker page is a few ordinary settings of the presenter table: a preset name, the side, two split values in steps of 5 percent, and one switch per panel. Steps instead of free values keep every row a list of values, so the reference, the export, the import and the reset need no new row type, and a splitter is operable by keyboard with the same steps. A preset writes the individual values, and a hand change names the arrangement `custom`, so there is one state and not a preset plus an overlay. A layout the presenter chose is theirs: the deck's `presenter` block and `?layout=` only supply values where nothing is stored, and the address wins for one page load without being saved. The new controls sit in the settings, the more menu and on the handles, and the bar keeps its approved look.

`pnyx present` opens the deck in an app window of an installed browser and the speaker page in the default browser. It starts a browser only from fixed paths or an explicit `--browser-path`, with an argument list and no shell, and uses a throw-away profile so the window flags always apply.

## Terminal output

The CLI draws through one small renderer of its own instead of a prompt or TUI library: the needs are a handful of blocks, a live region and a key reader, and the wizard already had raw key input. Every choice follows from the habits of well-made command lines. Output is decided per stream, so a pipe gets the plain lines that scripts read and no escape codes ([clig.dev](https://clig.dev/), [pnpm reporters](https://pnpm.io/cli/install)). Colour follows [no-color.org](https://no-color.org/) and `FORCE_COLOR`, with one accent, amber for warnings, red for errors and dim for the rest, as theme tokens ([Claude Code terminal config](https://code.claude.com/docs/en/terminal-config), [lipgloss](https://github.com/charmbracelet/lipgloss/blob/master/README.md)). Glyphs come as a set with ASCII stand-ins, chosen like [is-unicode-supported](https://github.com/sindresorhus/is-unicode-supported) does and like [clack](https://github.com/bombshell-dev/clack/blob/main/packages/prompts/src/common.ts) falls back. Spinners show only after a short delay and leave one result line with its run time ([clig.dev](https://clig.dev/)). Errors put the fix last, because the last line is the one people act on. The dev screen takes its ready block and single-key shortcuts from [Vite](https://github.com/vitejs/vite/blob/main/packages/vite/src/node/shortcuts.ts) and reads keys only where a question could be asked. Links are [OSC 8](https://gist.github.com/egmontkob/eb114294efbcd5adb1944c9f3cb5feda) where a terminal is known to show them ([adoption list](https://github.com/Alhadis/OSC8-Adoption)), always with the full address as text, and redraws use [synchronized output](https://gist.github.com/christianparpart/d8a62cc1ab659194337d73e399004036), which other terminals ignore.

The banner is three rows and decided in one place. An earlier banner was eleven rows, came from three call sites with their own copies of the rules, and its reveal moved the cursor up by a fixed count, so a row that wrapped (a narrow window, a resize during the reveal, a terminal that draws block glyphs two columns wide) left copies of the logo on screen. Running `pnyx init` and then `pnyx new` also printed it twice in a row. Now a run prints it at most once, a terminal tab gets it once and a one-line header after that, and every row of anything that redraws is cut to the width first. What the person sees is in [terminal output](../reference/terminal-output.md).

## Packages and dependencies

TypeScript on Node 22.14 or newer is the one ecosystem for the schema, the renderer, the MCP SDK and the browser tooling. Services are factory functions over narrow ports, with no container or decorators, so tests pass fakes and an injected clock. The operations behind the CLI and the MCP server live in `@pnyx/app`, and `@pnyx/cli` and `@pnyx/mcp` are thin adapters over it. Hosts, ports, URLs, file names, timeouts and colours live in two YAML files that a generator writes into each package.

Most commands need only Node. Playwright, `@cantoo/pdf-lib`, `mermaid` and `@pnyx/lint` are optional peers, each behind one adapter that loads it by name, and a missing one is an error value with the install command, never a stack trace. Where a feature is small enough, pnyx writes it instead of adding a dependency: the QR encoder, SHA-256, the zip and PowerPoint writers, the HTML sanitizer and the CSS scoper. Syntax highlighting goes through a port, and the default adapter uses Shiki with its JavaScript regex engine, so one highlighted deck works in every theme and colour scheme. The MCP server uses the official TypeScript SDK and does not pass `core` schemas to it, so the two `zod` versions never meet.

Nine open fonts are embedded as Latin and Cyrillic subsets, so a deck looks the same on every machine and calls no font CDN. A subset of the Lucide icons ships with the renderer, and a project can add its own SVG packs.

## Lint, charts and diagrams

A schema cannot see overflow, because that depends on fonts and the browser. The lint step therefore has two halves. A self-contained function measures the rendered page in headless Chromium and returns plain JSON, and every rule judges that JSON in Node, so rules are tested and documented without a browser. Contrast is measured on pixels, so gradients and photos count at their worst point.

Charts are drawn by the renderer as plain SVG with theme tokens, with labels on the marks, a `<title>` and a `<desc>` that lists the values, and no script. Diagrams are Mermaid source. Flowcharts are the common case on technical slides, and Mermaid's automatic layout drew lines through boxes, stacked arrow heads and ignored `direction` inside subgraphs. So the renderer reads the flowchart subset of Mermaid into plain data and draws it itself: a layered layout per group, frames for subgraphs, and an orthogonal path search over a grid of box sides and gap middles, with costs for bends, for sides that face away and for runs that other edges use, and a discount for runs that edges with the same end use, so they bundle. Text width is estimated from glyph classes, because render has no DOM. Labels are text nodes and colours are classes on theme tokens, so the picture follows the scheme. Mermaid source outside the subset keeps the Mermaid path: the CLI draws it at build time in the optional Playwright browser, the renderer receives the finished SVG through a port, and the strict sanitizer accepts it because every style is written into the elements as attributes. Those results are cached by a hash of source, theme tokens, size and fonts.

The browser lint measures contrast on pixels, with every text made transparent first, so a line that really runs behind a label counts, and the picture is judged as it is drawn.

## Technical slides

A deck for a technical talk lives on code, diagrams and commands, so those slides get the most care. The code palette is derived from the theme's own colours for each scheme, with every token kind at 4.5:1 or more against the code panel, so no theme can fall back to dim text on a tinted panel. Lines out of focus fade their colour towards the comment colour instead of their opacity, so they stay readable. One fit model in `core` decides the code size from 30 px down to the lint minimum of 22 px, and the schema reads the same model, so code that validates is never cut: code that does not fit is an error with the number of lines the slide holds. Callouts name line ranges, so a note and the lines it explains light up together.

Steps and cards take a short `command` or `code` line, because a command under each step is what makes a process concrete. `list` exists for plain points with an optional sign, so an agent does not force them into cards. Tones show a sign in the accent chip instead of a second colour, so a slide keeps one accent. The mark stays on every slide but is small and in the muted theme colour, so it reads as a signature and not as a second brand.

## Exports

PDF export prints through the browser, which keeps selectable text and exact colours. The outline, speaker-note annotations and one page per build step need `@cantoo/pdf-lib` after the print. The PowerPoint and zip writers are small own modules, so `pptx` needs only Playwright. Handout text that the standard Helvetica can show is real PDF text. Any other text is drawn as outlines of the embedded Inter and is not selectable.

## Agents and clients

The skill prefers the CLI with `--json` and falls back to MCP. The MCP server offers a small set of tools, because a large set costs context and invites wrong calls, and confines every path to a workspace root. Client configuration snippets come from one table that records what was read on an official page and what is unverified, and a snippet carries its caveat. Nothing is guessed silently.

`pnyx init` connects agents on this machine through each agent's own add command, with an argument list and no shell. It never edits an agent's settings or hook files. `pnyx new` creates a deck folder and has no agent step.

A second line of defence refuses a few commands in an agent session: `update` without `--check`, `migrate --write`, `mcp config --output`, `init` and `skill install` without `--dry-run`, and `present`. A session is detected from environment variables that clients set. It is not a boundary, because a process can unset them, so the permission system of the client stays the first line. See [agent safety](../agents/safety.md).

## Updates and compatibility

pnyx never updates itself, never checks in the background and sends no telemetry. `pnyx update --check` and `pnyx doctor --update-check` are the only registry requests pnyx makes, each only when you run it, and they send nothing but the package name. The install method is detected from the path of the running script, so the answer is the exact command for it. See [upgrading](upgrading.md).

The stable surface is the CLI commands, flags and exit codes, `--json` field names, config keys, `deck.md` fields, error codes, MCP tools and the `--pnx-*` tokens. It is written to snapshots in `contracts/`, and a compat check fails on a removal, a rename or a narrowed input. Additive changes pass. See [compatibility](../reference/compatibility.md).

## Licence, mark and identification

pnyx is MIT licensed with no CLA and no sign-off. Contributions come under the MIT licence. SPDX headers and a pinned hash of the licence text are checked by tests. Every page carries `<meta name="generator">`, and the page data records the generator and whether the mark is on.

Every slide carries the pnyx mark in the bottom right corner by default, and anyone switches it off with `watermark: false`, `--no-watermark` or the config key, with no key and no agreement. Supporting the project is voluntary, see [support pnyx](../how-to/support-pnyx.md). The renderer keeps author CSS from covering the mark by accident, and the runtime never styles it or lists it as a mark.

## Branches, releases and CI

Nobody pushes to `main` or `next`. Pull requests are squash-merged into `next`, where testing and the upgrade tests happen. One pull request with a merge commit moves `next` into `main`, so release-please sees the feature commits. The maintainer merges the release pull request and approves the `release` environment, and publishing uses npm trusted publishing with no token. See [how releases work](../how-to/release.md).

CI runs once per pull request. A pull request into `next` runs a lean tier, and a pull request into `main`, the schedule and a manual run run the full tier. One required check, `gate`, always reports, and skips happen inside the workflow because a required workflow that is skipped by a `paths` filter stays pending. See [repository settings](../how-to/repository-settings.md).
