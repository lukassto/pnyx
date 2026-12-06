# Threat model

This page lists what pnyx protects, from whom, and where the limits are. It supports the [safe rendering decision](../adr/0009-safe-rendering.md) and the [security policy](../../SECURITY.md).

## What is protected?

- The machine of the person who opens a deck in a browser.
- The files on the machine of the person who runs the CLI or the MCP server.
- The presenter's session while `pnyx serve` is running.
- The supply chain of the published packages.

## Who is the attacker?

| Attacker | How they reach pnyx |
| --- | --- |
| Author of a deck, theme or template | A deck or template from someone else, opened or built by you. |
| A prompt injection | Text in a web page, issue or file that makes an agent write or run something. |
| A web page | A page in your browser that talks to `pnyx serve` on localhost. |
| A package or dependency publisher | A compromised dependency or a look-alike package name. |

## What are the trust boundaries?

| Boundary | Rule |
| --- | --- |
| Deck content to HTML | Data only. All text is escaped, Markdown has raw HTML disabled, links are https, mailto or relative, images stay inside the deck folder, the page carries a CSP that allows only the pnyx runtime script and no network request. This is the trust level `strict`, the default. |
| Author HTML, layouts and CSS (`extended`) | Only after the deck says `trust: extended`. HTML and layout output pass an allowlist sanitizer, CSS is scoped to the stage and checked, the CSP does not change. See [trust levels](../how-to/trust-levels.md). |
| Author scripts (`custom`) | Only after the deck says `trust: custom`. Scripts run hashed in the CSP, still with no network, no eval and local files only. The build warns and the level is recorded in the page data. An agent cannot raise the level without `confirmTrust`, which the skill tells it to get from the person. |
| Theme and template to CSS | Validated tokens only. No raw string reaches a style element. |
| Agent to CLI or MCP | Paths are resolved to real paths and confined to the project root or workspace root. A symlink that leaves the root is refused. |
| Browser to `pnyx serve` | Binds to 127.0.0.1 by default, requires a token, checks Origin and Host. `--lan` is an explicit choice. |
| Packages to users | Published with provenance through trusted publishing. Few runtime dependencies, each recorded in an ADR. |

## What does the pnyx mark protect?

Nothing about the user's security. The mark is a default label. Anyone can switch it off with `watermark: false`, and the output is static HTML that anyone can edit. See [licensing](licensing.md#what-to-expect-from-the-pnyx-mark).

## What does pnyx not protect against?

- A deck at the level `custom` that does something harmful with the rights a local script has inside the page: draw over slides, read the slide text, burn CPU. It cannot reach the network or the file system. Read custom scripts before you present.
- A deck that says something false or harmful. Safe rendering limits what a deck can do, not what it says.
- A user who runs `pnyx serve --lan` on a network they do not trust, and shares the token.
- A compromised machine or browser.
- Lint and export drive Chromium through Playwright. A Chromium vulnerability is outside pnyx.

## What does pnyx not send?

pnyx has no telemetry. It makes no network request on its own: the CLI, the MCP server and the generated decks do not contact any host. The optional `pnyx serve` accepts connections only as described above.
